package apperrors

import "errors"

var (
	NotFound              = errors.New("not found")
	InvalidCredentials    = errors.New("invalid credentials")
	SessionInvalid        = errors.New("session invalid")
	ResourceChanged       = errors.New("resource changed")
	BootstrapClosed       = errors.New("bootstrap closed")
	Unavailable           = errors.New("service unavailable")
	Busy                  = errors.New("service busy")
	InvalidImage          = errors.New("invalid image")
	PayloadTooLarge       = errors.New("payload too large")
	SlugExists            = errors.New("slug exists")
	UsernameExists        = errors.New("username exists")
	CategoryNotEmpty      = errors.New("category not empty")
	CategoryDepthConflict = errors.New("category depth conflict")
	SelfAccountProtected  = errors.New("self account protected")
	LastActiveAdmin       = errors.New("last active admin")
	DemoConfigRequired    = errors.New("demo config required")
	TargetNotAllowed      = errors.New("target not allowed")
	HealthBusy            = errors.New("health check busy")
	ThumbnailExists       = errors.New("thumbnail exists")
	MediaBusy             = errors.New("media busy")
	MediaSourceFailed     = errors.New("media source failed")
	MediaTimeout          = errors.New("media timeout")
)

type FieldError struct {
	Field   string `json:"field"`
	Code    string `json:"code"`
	Message string `json:"message"`
}

type ValidationError struct{ Fields []FieldError }

func (e *ValidationError) Error() string { return "validation failed" }
