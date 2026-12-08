package demos

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"github.com/gin-gonic/gin"
	"io"
	"math"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"showcase/internal/apperrors"
	"showcase/internal/httpx"
	"showcase/internal/networkpolicy"
	"strconv"
	"time"
)

type MediaTools struct{ Chromium, FFmpeg, FFprobe string }

func (s *Service) SetMediaTools(tools MediaTools) { s.mediaTools = tools }
func mediaURLAllowed(base, raw string) bool {
	a, err := url.Parse(base)
	if err != nil {
		return false
	}
	b, err := url.Parse(raw)
	return err == nil && (b.Scheme == "http" || b.Scheme == "https") && b.User == nil && networkpolicy.SameOrigin(a, b)
}

type boundedBuffer struct {
	bytes.Buffer
	max int
}

func (b *boundedBuffer) Write(data []byte) (int, error) {
	if len(data) > b.max-b.Len() {
		return 0, apperrors.PayloadTooLarge
	}
	return b.Buffer.Write(data)
}
func videoFrame(ctx context.Context, file, ffmpeg, ffprobe string) ([]byte, error) {
	var probe boundedBuffer
	probe.max = 64 * 1024
	cmd := exec.CommandContext(ctx, ffprobe, "-v", "error", "-protocol_whitelist", "file,pipe", "-format_whitelist", "mov,matroska,webm,avi", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", file)
	cmd.Stdout = &probe
	if err := cmd.Run(); err != nil {
		return nil, apperrors.MediaSourceFailed
	}
	var data struct {
		Streams []struct{ Width, Height int }
		Format  struct{ Duration string }
	}
	if err := json.Unmarshal(probe.Bytes(), &data); err != nil || len(data.Streams) != 1 || data.Streams[0].Width < 1 || data.Streams[0].Height < 1 || int64(data.Streams[0].Width)*int64(data.Streams[0].Height) > 20_000_000 {
		return nil, apperrors.MediaSourceFailed
	}
	seek := 0.0
	if d, err := strconv.ParseFloat(data.Format.Duration, 64); err == nil && d > 0 && !math.IsNaN(d) && !math.IsInf(d, 0) {
		seek = math.Min(3.0, d*0.2)
		if seek < 0.25 {
			seek = 0
		}
	}
	runFFmpeg := func(seekSec float64, useThumbnail bool) ([]byte, error) {
		var output boundedBuffer
		output.max = 5 * 1024 * 1024
		args := []string{"-nostdin", "-v", "error", "-threads", "1", "-protocol_whitelist", "file,pipe", "-format_whitelist", "mov,matroska,webm,avi"}
		if seekSec > 0 {
			args = append(args, "-ss", strconv.FormatFloat(seekSec, 'f', 2, 64))
		}
		vf := "scale=960:540:force_original_aspect_ratio=decrease,pad=960:540:(ow-iw)/2:(oh-ih)/2:white"
		if useThumbnail {
			vf = "thumbnail=n=30," + vf
		}
		args = append(args, "-i", file, "-frames:v", "1", "-vf", vf, "-threads", "1", "-f", "image2pipe", "-vcodec", "png", "pipe:1")
		c := exec.CommandContext(ctx, ffmpeg, args...)
		c.Stdout = &output
		if err := c.Run(); err != nil {
			return nil, err
		}
		if output.Len() == 0 {
			return nil, errors.New("empty frame")
		}
		return output.Bytes(), nil
	}
	if frame, err := runFFmpeg(seek, true); err == nil {
		return frame, nil
	}
	frame, err := runFFmpeg(0, false)
	if err != nil {
		return nil, apperrors.MediaSourceFailed
	}
	return frame, nil
}
func (s *Service) videoThumbnail(ctx context.Context, raw string) ([]byte, error) {
	if err := s.policy.Video(raw); err != nil {
		return nil, err
	}
	req, err := http.NewRequestWithContext(ctx, "GET", raw, nil)
	if err != nil {
		return nil, apperrors.MediaSourceFailed
	}
	res, err := s.policy.Client("video").Do(req)
	if err != nil {
		return nil, apperrors.MediaSourceFailed
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return nil, apperrors.MediaSourceFailed
	}
	file, err := os.CreateTemp("", "showcase-video-*.media")
	if err != nil {
		return nil, apperrors.Unavailable
	}
	name := file.Name()
	defer os.Remove(name)
	n, err := io.Copy(file, io.LimitReader(res.Body, 64*1024*1024+1))
	closeErr := file.Close()
	if err != nil || closeErr != nil || n > 64*1024*1024 {
		return nil, apperrors.MediaSourceFailed
	}
	return videoFrame(ctx, name, s.mediaTools.FFmpeg, s.mediaTools.FFprobe)
}
func (s *Service) GenerateThumbnail(ctx context.Context, id int64) (Response, error) {
	select {
	case s.uploads <- struct{}{}:
		defer func() { <-s.uploads }()
	default:
		return Response{}, apperrors.MediaBusy
	}
	ctx, cancel := context.WithTimeout(ctx, 60*time.Second)
	defer cancel()
	snapshot, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return Response{}, err
	}
	if snapshot.ThumbnailURL != nil {
		return Response{}, apperrors.ThumbnailExists
	}
	var image []byte
	if snapshot.Type == "web" && snapshot.Config != nil {
		if s.mediaTools.Chromium == "" {
			return Response{}, apperrors.Unavailable
		}
		image, err = s.webThumbnail(ctx, snapshot.Config.TargetURL)
	} else if snapshot.Type == "video" && snapshot.SourceURL != nil {
		if s.mediaTools.FFmpeg == "" || s.mediaTools.FFprobe == "" {
			return Response{}, apperrors.Unavailable
		}
		image, err = s.videoThumbnail(ctx, *snapshot.SourceURL)
	} else {
		return Response{}, apperrors.MediaSourceFailed
	}
	if err != nil {
		if errors.Is(ctx.Err(), context.DeadlineExceeded) {
			return Response{}, apperrors.MediaTimeout
		}
		return Response{}, err
	}
	image, err = NormalizeThumbnail(ctx, image, s.encoder)
	if err != nil {
		return Response{}, err
	}
	return s.saveThumbnail(ctx, snapshot, image)
}
func (c *Controller) GenerateThumbnail(ctx *gin.Context) {
	id, ok := httpx.ID(ctx)
	if !ok {
		return
	}
	if _, ok := httpx.Query(ctx); !ok || !httpx.NoBody(ctx) {
		return
	}
	result, err := c.service.GenerateThumbnail(ctx.Request.Context(), id)
	if err != nil {
		httpx.Error(ctx, err)
		return
	}
	httpx.Data(ctx, 200, result)
}
func resolveMediaTool(name string) string {
	path, err := exec.LookPath(name)
	if err != nil {
		return ""
	}
	absolute, err := filepath.Abs(path)
	if err != nil {
		return ""
	}
	return absolute
}
func DefaultMediaTools() MediaTools {
	return MediaTools{Chromium: resolveMediaTool("chromium"), FFmpeg: resolveMediaTool("ffmpeg"), FFprobe: resolveMediaTool("ffprobe")}
}
