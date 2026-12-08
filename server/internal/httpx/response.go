package httpx

import (
	"bytes"
	"encoding/json"
	"errors"
	"github.com/gin-gonic/gin"
	"io"
	"mime"
	"net/http"
	"showcase/internal/apperrors"
	"time"
)

type ErrorResponse struct {
	Code    string                 `json:"code"`
	Message string                 `json:"message"`
	Errors  []apperrors.FieldError `json:"errors"`
}

func Fail(c *gin.Context, status int, code, message string) {
	c.AbortWithStatusJSON(status, ErrorResponse{Code: code, Message: message, Errors: []apperrors.FieldError{}})
}
func Data(c *gin.Context, status int, data any) { c.JSON(status, gin.H{"data": data}) }
func Error(c *gin.Context, err error) {
	var validation *apperrors.ValidationError
	switch {
	case errors.As(err, &validation):
		c.AbortWithStatusJSON(422, ErrorResponse{Code: "VALIDATION_ERROR", Message: "Dữ liệu không hợp lệ.", Errors: validation.Fields})
	case errors.Is(err, apperrors.InvalidCredentials):
		Fail(c, 401, "INVALID_CREDENTIALS", "Tên đăng nhập hoặc mật khẩu không chính xác.")
	case errors.Is(err, apperrors.SessionInvalid):
		Fail(c, 401, "SESSION_INVALID", "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.")
	case errors.Is(err, apperrors.NotFound):
		Fail(c, 404, "NOT_FOUND", "Không tìm thấy tài nguyên.")
	case errors.Is(err, apperrors.SlugExists):
		Fail(c, 409, "SLUG_EXISTS", "Slug đã được sử dụng.")
	case errors.Is(err, apperrors.UsernameExists):
		Fail(c, 409, "USERNAME_EXISTS", "Tên đăng nhập đã được sử dụng.")
	case errors.Is(err, apperrors.CategoryNotEmpty):
		Fail(c, 409, "CATEGORY_NOT_EMPTY", "Danh mục còn danh mục con hoặc demo.")
	case errors.Is(err, apperrors.CategoryDepthConflict):
		Fail(c, 409, "CATEGORY_DEPTH_CONFLICT", "Không thể di chuyển danh mục đang có con xuống cấp hai.")
	case errors.Is(err, apperrors.SelfAccountProtected):
		Fail(c, 409, "SELF_ACCOUNT_PROTECTED", "Không thể xóa hoặc vô hiệu hóa tài khoản đang sử dụng.")
	case errors.Is(err, apperrors.LastActiveAdmin):
		Fail(c, 409, "LAST_ACTIVE_ADMIN", "Phải giữ ít nhất một quản trị viên hoạt động.")
	case errors.Is(err, apperrors.DemoConfigRequired):
		Fail(c, 422, "DEMO_CONFIG_REQUIRED", "Demo web cần cấu hình kết nối.")
	case errors.Is(err, apperrors.TargetNotAllowed):
		Fail(c, 422, "TARGET_NOT_ALLOWED", "Địa chỉ demo chưa được cấu hình cho phép.")
	case errors.Is(err, apperrors.ResourceChanged):
		Fail(c, 409, "RESOURCE_CHANGED", "Dữ liệu đã thay đổi. Vui lòng tải lại.")
	case errors.Is(err, apperrors.ThumbnailExists):
		Fail(c, 409, "THUMBNAIL_EXISTS", "Demo đã có thumbnail. Hãy bỏ reference trước khi tạo lại.")
	case errors.Is(err, apperrors.MediaSourceFailed):
		Fail(c, 502, "MEDIA_SOURCE_FAILED", "Không xử lý được nguồn media.")
	case errors.Is(err, apperrors.MediaTimeout):
		Fail(c, 504, "MEDIA_TIMEOUT", "Tác vụ media vượt thời gian cho phép.")
	case errors.Is(err, apperrors.HealthBusy):
		c.Header("Retry-After", "5")
		Fail(c, 503, "HEALTH_CHECK_BUSY", "Dịch vụ kiểm tra kết nối đang bận.")
	case errors.Is(err, apperrors.MediaBusy):
		c.Header("Retry-After", "5")
		Fail(c, 503, "MEDIA_BUSY", "Dịch vụ media đang bận.")
	case errors.Is(err, apperrors.Busy):
		c.Header("Retry-After", "5")
		Fail(c, 503, "SERVICE_UNAVAILABLE", "Dịch vụ đang bận.")
	case errors.Is(err, apperrors.Unavailable):
		Fail(c, 503, "SERVICE_UNAVAILABLE", "Dịch vụ tạm thời không khả dụng.")
	case errors.Is(err, apperrors.PayloadTooLarge):
		Fail(c, 413, "PAYLOAD_TOO_LARGE", "Dữ liệu vượt giới hạn cho phép.")
	case errors.Is(err, apperrors.InvalidImage):
		Fail(c, 422, "VALIDATION_ERROR", "Ảnh không hợp lệ hoặc không được hỗ trợ.")
	default:
		Fail(c, 500, "INTERNAL_ERROR", "Đã xảy ra lỗi hệ thống.")
	}
}
func DecodeJSON(c *gin.Context, target any) bool {
	media, _, err := mime.ParseMediaType(c.GetHeader("Content-Type"))
	if err != nil || media != "application/json" {
		Fail(c, 415, "UNSUPPORTED_MEDIA_TYPE", "Yêu cầu application/json.")
		return false
	}
	c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, 64*1024)
	// Buffer the bounded input before decoding so oversized trailing data is not ignored.
	body, err := io.ReadAll(c.Request.Body)
	if err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			Error(c, apperrors.PayloadTooLarge)
		} else {
			Fail(c, 400, "BAD_REQUEST", "Không đọc được dữ liệu.")
		}
		return false
	}
	if !bytes.HasPrefix(bytes.TrimSpace(body), []byte("{")) {
		Fail(c, 400, "BAD_REQUEST", "Cần JSON object.")
		return false
	}
	decoder := json.NewDecoder(bytes.NewReader(body))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(target); err != nil {
		var typeErr *json.UnmarshalTypeError
		if errors.As(err, &typeErr) {
			c.AbortWithStatusJSON(422, ErrorResponse{Code: "VALIDATION_ERROR", Message: "Kiểu dữ liệu không hợp lệ.", Errors: []apperrors.FieldError{{Field: typeErr.Field, Code: "INVALID_TYPE", Message: "Kiểu dữ liệu không hợp lệ."}}})
		} else {
			Fail(c, 400, "BAD_REQUEST", "JSON hoặc trường dữ liệu không hợp lệ.")
		}
		return false
	}
	var extra any
	if err := decoder.Decode(&extra); err != io.EOF {
		Fail(c, 400, "BAD_REQUEST", "Chỉ chấp nhận một JSON object.")
		return false
	}
	return true
}

// CookieMaxAge never extends the token lifetime, including fractional current seconds.
func CookieMaxAge(expiry, now time.Time) int { return max(0, int(expiry.Sub(now).Seconds())) }
