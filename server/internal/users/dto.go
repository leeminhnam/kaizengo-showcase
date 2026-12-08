package users

import "time"

type Response struct {
	ID          int64      `json:"id"`
	Username    string     `json:"username"`
	IsActive    bool       `json:"is_active"`
	LastLoginAt *time.Time `json:"last_login_at"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`
}

func ToResponse(user User) Response {
	var last *time.Time
	if user.LastLoginAt != nil {
		utc := user.LastLoginAt.UTC()
		last = &utc
	}
	return Response{ID: user.ID, Username: user.Username, IsActive: user.IsActive, LastLoginAt: last, CreatedAt: user.CreatedAt.UTC(), UpdatedAt: user.UpdatedAt.UTC()}
}
