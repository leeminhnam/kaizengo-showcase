package demos

import (
	"bytes"
	"context"
	"errors"
	"github.com/gin-gonic/gin"
	"io"
	"mime"
	"net/http"
	"showcase/internal/apperrors"
	"showcase/internal/httpx"
	"strconv"
	"time"
)

type Controller struct {
	service *Service
	uploads chan struct{}
}

func NewController(service *Service) *Controller {
	return &Controller{service: service, uploads: make(chan struct{}, 2)}
}
func (c *Controller) UploadThumbnail(ctx *gin.Context) {
	// Admit at most two bodies before buffering; the service separately bounds image processing.
	select {
	case c.uploads <- struct{}{}:
		defer func() { <-c.uploads }()
	default:
		httpx.Error(ctx, apperrors.Busy)
		return
	}
	id, err := strconv.ParseInt(ctx.Param("id"), 10, 64)
	if err != nil || id < 1 || id > 9007199254740991 {
		httpx.Fail(ctx, 422, "VALIDATION_ERROR", "ID không hợp lệ.")
		return
	}
	if ctx.Request.URL.RawQuery != "" {
		httpx.Fail(ctx, 400, "BAD_REQUEST", "Endpoint không nhận query.")
		return
	}
	media, _, err := mime.ParseMediaType(ctx.GetHeader("Content-Type"))
	if err != nil || media != "multipart/form-data" {
		httpx.Fail(ctx, 415, "UNSUPPORTED_MEDIA_TYPE", "Yêu cầu multipart/form-data.")
		return
	}
	body, err := io.ReadAll(http.MaxBytesReader(ctx.Writer, ctx.Request.Body, 6*1024*1024))
	if err != nil {
		var maxBytes *http.MaxBytesError
		if errors.As(err, &maxBytes) {
			httpx.Error(ctx, apperrors.PayloadTooLarge)
		} else {
			httpx.Fail(ctx, 400, "BAD_REQUEST", "Không đọc được multipart.")
		}
		return
	}
	// Bound the complete request, including epilogue bytes ignored by multipart.Reader.
	ctx.Request.Body = io.NopCloser(bytes.NewReader(body))
	reader, err := ctx.Request.MultipartReader()
	if err != nil {
		httpx.Fail(ctx, 400, "BAD_REQUEST", "Multipart không hợp lệ.")
		return
	}
	var image []byte
	parts := 0
	for {
		part, err := reader.NextPart()
		if err == io.EOF {
			break
		}
		if err != nil {
			var maxBytes *http.MaxBytesError
			if errors.As(err, &maxBytes) {
				httpx.Error(ctx, apperrors.PayloadTooLarge)
			} else {
				httpx.Fail(ctx, 400, "BAD_REQUEST", "Multipart không hợp lệ.")
			}
			return
		}
		parts++
		if parts != 1 || part.FormName() != "file" || part.FileName() == "" {
			part.Close()
			httpx.Fail(ctx, 400, "BAD_REQUEST", "Chỉ nhận một file tên file.")
			return
		}
		image, err = io.ReadAll(io.LimitReader(part, MaxThumbnailBytes+1))
		part.Close()
		if err != nil {
			httpx.Fail(ctx, 400, "BAD_REQUEST", "Không đọc được file.")
			return
		}
		if len(image) > MaxThumbnailBytes {
			httpx.Error(ctx, apperrors.PayloadTooLarge)
			return
		}
	}
	if parts != 1 {
		httpx.Fail(ctx, 422, "VALIDATION_ERROR", "Cần một file ảnh.")
		return
	}
	result, err := c.service.UploadThumbnail(ctx.Request.Context(), id, image)
	if err != nil {
		httpx.Error(ctx, err)
		return
	}
	httpx.Data(ctx, 200, result)
}
func (c *Controller) Thumbnail(ctx *gin.Context) {
	if ctx.Request.URL.RawQuery != "" {
		httpx.Fail(ctx, 400, "BAD_REQUEST", "Endpoint không nhận query.")
		return
	}
	requestCtx, cancel := context.WithTimeout(ctx.Request.Context(), 30*time.Second)
	defer cancel()
	_, admin := ctx.Get("principal")
	object, size, err := c.service.ReadThumbnail(requestCtx, ctx.Param("key"), admin)
	if err != nil {
		httpx.Error(ctx, err)
		return
	}
	defer object.Close()
	ctx.Header("Content-Type", "image/webp")
	ctx.Header("Content-Length", strconv.FormatInt(size, 10))
	ctx.Header("X-Content-Type-Options", "nosniff")
	if ctx.Request.Method == "HEAD" {
		ctx.Status(200)
		return
	}
	ctx.Status(200)
	_, _ = io.CopyN(ctx.Writer, object, size)
}
