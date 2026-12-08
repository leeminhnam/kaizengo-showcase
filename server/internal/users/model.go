package users

import "time"

type User struct {
	ID           int64
	Username     string
	PasswordHash string `json:"-"`
	IsActive     bool
	LastLoginAt  *time.Time
	CreatedAt    time.Time
	UpdatedAt    time.Time
}
