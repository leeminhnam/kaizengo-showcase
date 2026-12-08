package users

import "showcase/internal/validation"

type CreateRequest struct {
	Username validation.Field[string] `json:"username"`
	Password validation.Field[string] `json:"password"`
	IsActive validation.Field[bool]   `json:"is_active"`
}
type PatchRequest struct {
	Username validation.Field[string] `json:"username"`
	IsActive validation.Field[bool]   `json:"is_active"`
}
type PasswordRequest struct {
	Password validation.Field[string] `json:"password"`
}
