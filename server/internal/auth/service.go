package auth

import (
	"context"
	"errors"
	"strconv"
	"strings"
	"time"

	"showcase/internal/apperrors"
	"showcase/internal/security"
	"showcase/internal/users"
)

type Service struct {
	users     *users.Repository
	secret    []byte
	now       func() time.Time
	dummyHash string
}

func NewService(repo *users.Repository, secret []byte, now func() time.Time) (*Service, error) {
	if len(secret) < 32 {
		return nil, errors.New("session secret too short")
	}
	dummy, err := security.HashPassword("dummy-password-not-an-account")
	if err != nil {
		return nil, err
	}
	return &Service{users: repo, secret: secret, now: now, dummyHash: dummy}, nil
}

func normalizeUsername(raw string) (string, error) {
	return users.NormalizeUsername(raw)
}

func (s *Service) Login(ctx context.Context, req LoginRequest) (LoginResult, error) {
	var result LoginResult
	if strings.TrimSpace(req.Username) == "" || req.Password == "" {
		return result, &apperrors.ValidationError{Fields: []apperrors.FieldError{{Field: "username", Code: "REQUIRED", Message: "Vui lòng nhập tên đăng nhập và mật khẩu."}}}
	}
	username, err := normalizeUsername(req.Username)
	if err != nil {
		return result, err
	}
	user, err := s.users.FindByUsername(ctx, username)
	missing := errors.Is(err, apperrors.NotFound)
	if err != nil && !missing {
		return result, err
	}
	hash := user.PasswordHash
	if missing {
		hash = s.dummyHash
	}
	matches, err := security.VerifyPassword(hash, req.Password)
	if err != nil {
		return result, apperrors.Unavailable
	}
	if missing || !user.IsActive || !matches {
		return result, apperrors.InvalidCredentials
	}
	current, err := s.users.CompleteLogin(ctx, user, s.now().UTC())
	if errors.Is(err, apperrors.ResourceChanged) {
		return result, apperrors.InvalidCredentials
	}
	if err != nil {
		return result, err
	}
	token, expiry, err := security.IssueSession(current.ID, current.UpdatedAt, s.now().UTC(), s.secret)
	if err != nil {
		return result, apperrors.Unavailable
	}
	return LoginResult{User: users.ToResponse(current), Token: token, ExpiresAt: expiry}, nil
}

func (s *Service) Authenticate(ctx context.Context, token string) (users.Response, error) {
	claims, err := security.ParseSession(token, s.now().UTC(), s.secret)
	if err != nil {
		return users.Response{}, apperrors.SessionInvalid
	}
	id, _ := strconv.ParseInt(claims.Subject, 10, 64)
	user, err := s.users.FindByID(ctx, id)
	if errors.Is(err, apperrors.NotFound) {
		return users.Response{}, apperrors.SessionInvalid
	}
	if err != nil {
		return users.Response{}, err
	}
	if !user.IsActive || user.UpdatedAt.UTC().Format(time.RFC3339Nano) != claims.UV {
		return users.Response{}, apperrors.SessionInvalid
	}
	return users.ToResponse(user), nil
}

func (s *Service) Logout(ctx context.Context, token string) error {
	claims, err := security.ParseSession(token, s.now().UTC(), s.secret)
	if err != nil {
		return nil
	}
	id, _ := strconv.ParseInt(claims.Subject, 10, 64)
	version, _ := time.Parse(time.RFC3339Nano, claims.UV)
	return s.users.RevokeSessions(ctx, id, version)
}

func (s *Service) CreateInitialAdmin(ctx context.Context, username, password string) error {
	name, err := normalizeUsername(username)
	if err != nil {
		return err
	}
	if err := security.ValidatePassword(password); err != nil {
		return &apperrors.ValidationError{Fields: []apperrors.FieldError{{Field: "password", Code: "INVALID_LENGTH", Message: "Mật khẩu phải có 8-128 ký tự Unicode."}}}
	}
	hash, err := security.HashPassword(password)
	if err != nil {
		return apperrors.Unavailable
	}
	return s.users.CreateInitialAdmin(ctx, name, hash, s.now().UTC())
}
