package auth

import (
	"showcase/internal/users"
	"time"
)

type LoginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}
type LoginResponse struct {
	User      users.Response `json:"user"`
	ExpiresAt time.Time      `json:"expires_at"`
}
type LoginResult struct {
	User      users.Response
	Token     string
	ExpiresAt time.Time
}
