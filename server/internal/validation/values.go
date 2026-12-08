package validation

import (
	"regexp"
	"showcase/internal/apperrors"
	"strings"
	"unicode/utf8"
)

const MaxID int64 = 9007199254740991

var slugPattern = regexp.MustCompile(`^[a-z0-9]+(-[a-z0-9]+)*$`)

func Error(field, code, message string) error {
	return &apperrors.ValidationError{Fields: []apperrors.FieldError{{Field: field, Code: code, Message: message}}}
}
func NameSlug(name *string, slug string) error {
	*name = strings.TrimSpace(*name)
	if !utf8.ValidString(*name) || utf8.RuneCountInString(*name) < 1 || utf8.RuneCountInString(*name) > 255 {
		return Error("name", "INVALID_LENGTH", "Tên phải có 1-255 ký tự.")
	}
	if len(slug) > 255 || !slugPattern.MatchString(slug) {
		return Error("slug", "INVALID", "Slug phải có 1-255 ký tự a-z, 0-9, phân cách bằng gạch nối.")
	}
	return nil
}
func Sort(value int) error {
	if value < 1 || int64(value) > 2147483647 {
		return Error("sort_order", "OUT_OF_RANGE", "Thứ tự phải từ 1 đến 2147483647.")
	}
	return nil
}
func ID(value int64, field string) error {
	if value < 1 || value > MaxID {
		return Error(field, "INVALID", "ID phải là số nguyên dương trong phạm vi cho phép.")
	}
	return nil
}
func EmptyPatch() error {
	return Error("body", "EMPTY_PATCH", "Cần ít nhất một trường cập nhật.")
}
func URLLength(value string) bool {
	return utf8.ValidString(value) && len(value) > 0 && utf8.RuneCountInString(value) <= 2048
}
