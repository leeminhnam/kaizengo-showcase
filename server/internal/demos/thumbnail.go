package demos

import (
	"bytes"
	"context"
	"encoding/binary"
	"golang.org/x/image/draw"
	_ "golang.org/x/image/webp"
	"image"
	"image/color"
	_ "image/jpeg"
	"image/png"
	"os"
	"os/exec"
	"path/filepath"
	"showcase/internal/apperrors"
	"time"
)

const MaxThumbnailBytes = 5 * 1024 * 1024

func NormalizeThumbnail(ctx context.Context, data []byte, encoder string) ([]byte, error) {
	if len(data) > MaxThumbnailBytes {
		return nil, apperrors.PayloadTooLarge
	}
	cfg, format, err := image.DecodeConfig(bytes.NewReader(data))
	if err != nil || (format != "jpeg" && format != "png" && format != "webp") || cfg.Width < 1 || cfg.Height < 1 || int64(cfg.Width)*int64(cfg.Height) > 20_000_000 {
		return nil, apperrors.InvalidImage
	}
	if animated(data, format) {
		return nil, apperrors.InvalidImage
	}
	source, decodedFormat, err := image.Decode(bytes.NewReader(data))
	if err != nil || decodedFormat != format {
		return nil, apperrors.InvalidImage
	}
	canvas := image.NewNRGBA(image.Rect(0, 0, 960, 540))
	draw.Draw(canvas, canvas.Bounds(), &image.Uniform{C: color.White}, image.Point{}, draw.Src)
	width, height := 960, 540
	if int64(cfg.Width)*540 > int64(cfg.Height)*960 {
		height = max(1, cfg.Height*960/cfg.Width)
	} else {
		width = max(1, cfg.Width*540/cfg.Height)
	}
	target := image.Rect((960-width)/2, (540-height)/2, (960+width)/2, (540+height)/2)
	draw.ApproxBiLinear.Scale(canvas, target, source, source.Bounds(), draw.Over, nil)
	directory, err := os.MkdirTemp("", "showcase-thumbnail-")
	if err != nil {
		return nil, apperrors.Unavailable
	}
	defer os.RemoveAll(directory)
	input, output := filepath.Join(directory, "input.png"), filepath.Join(directory, "output.webp")
	file, err := os.OpenFile(input, os.O_CREATE|os.O_WRONLY, 0600)
	if err != nil {
		return nil, apperrors.Unavailable
	}
	encodeErr := (&png.Encoder{CompressionLevel: png.BestSpeed}).Encode(file, canvas)
	closeErr := file.Close()
	if encodeErr != nil || closeErr != nil {
		return nil, apperrors.Unavailable
	}
	processCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
	defer cancel()
	// Arguments are fixed, and paths are server-generated. Never invoke a shell with user input.
	if err := exec.CommandContext(processCtx, encoder, "-quiet", "-q", "80", input, "-o", output).Run(); err != nil {
		return nil, apperrors.Unavailable
	}
	result, err := os.ReadFile(output)
	if err != nil || len(result) > MaxThumbnailBytes {
		return nil, apperrors.Unavailable
	}
	return result, nil
}

func animated(data []byte, format string) bool {
	switch format {
	case "png":
		for pos := 8; pos+12 <= len(data); {
			size := int64(binary.BigEndian.Uint32(data[pos : pos+4]))
			end := int64(pos) + 12 + size
			if end > int64(len(data)) {
				return true
			}
			if string(data[pos+4:pos+8]) == "acTL" {
				return true
			}
			pos = int(end)
		}
	case "webp":
		for pos := 12; pos+8 <= len(data); {
			size := int64(binary.LittleEndian.Uint32(data[pos+4 : pos+8]))
			end := int64(pos) + 8 + size
			if end > int64(len(data)) {
				return true
			}
			chunk := string(data[pos : pos+4])
			if chunk == "ANIM" || chunk == "ANMF" || (chunk == "VP8X" && size >= 1 && data[pos+8]&2 != 0) {
				return true
			}
			pos = int(end + size%2)
		}
	}
	return false
}
