package users

import (
	"context"
	"regexp"
	"showcase/internal/apperrors"
	"showcase/internal/security"
	"showcase/internal/validation"
	"strings"
)

var usernamePattern = regexp.MustCompile(`^[A-Za-z0-9._-]{3,100}$`)

func NormalizeUsername(raw string) (string, error) {
	name := strings.TrimSpace(raw)
	if !usernamePattern.MatchString(name) {
		return "", validation.Error("username", "INVALID", "Tên đăng nhập cần 3-100 ký tự a-z, 0-9, dấu chấm, gạch dưới hoặc gạch nối.")
	}
	return strings.ToLower(name), nil
}

type Service struct{ repo *Repository }

func NewService(repo *Repository) *Service { return &Service{repo: repo} }
func passwordHash(field validation.Field[string]) (string, error) {
	if !field.Set || field.Null || security.ValidatePassword(field.Value) != nil {
		return "", validation.Error("password", "INVALID_LENGTH", "Mật khẩu phải có 8-128 ký tự Unicode.")
	}
	hash, err := security.HashPassword(field.Value)
	if err != nil {
		return "", apperrors.Unavailable
	}
	return hash, nil
}
func (s *Service) Create(ctx context.Context, req CreateRequest) (Response, error) {
	var name string
	if err := validation.Apply(req.Username, &name, "username"); err != nil {
		return Response{}, err
	}
	name, err := NormalizeUsername(name)
	if err != nil {
		return Response{}, err
	}
	active := true
	if err := validation.Apply(req.IsActive, &active, "is_active"); err != nil {
		return Response{}, err
	}
	hash, err := passwordHash(req.Password)
	if err != nil {
		return Response{}, err
	}
	item, err := s.repo.Create(ctx, User{Username: name, PasswordHash: hash, IsActive: active})
	if err != nil {
		return Response{}, err
	}
	return ToResponse(item), nil
}
func (s *Service) Update(ctx context.Context, id, actor int64, req PatchRequest) (Response, error) {
	if !req.Username.Set && !req.IsActive.Set {
		return Response{}, validation.EmptyPatch()
	}
	item, err := s.repo.Mutate(ctx, id, actor, func(current User) (User, error) {
		if err := validation.Apply(req.Username, &current.Username, "username"); err != nil {
			return current, err
		}
		name, err := NormalizeUsername(current.Username)
		if err != nil {
			return current, err
		}
		current.Username = name
		if err := validation.Apply(req.IsActive, &current.IsActive, "is_active"); err != nil {
			return current, err
		}
		return current, nil
	})
	if err != nil {
		return Response{}, err
	}
	return ToResponse(item), nil
}
func (s *Service) ChangePassword(ctx context.Context, id, actor int64, req PasswordRequest) error {
	hash, err := passwordHash(req.Password)
	if err != nil {
		return err
	}
	_, err = s.repo.Mutate(ctx, id, actor, func(u User) (User, error) { u.PasswordHash = hash; return u, nil })
	return err
}
func (s *Service) Get(ctx context.Context, id int64) (Response, error) {
	item, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return Response{}, err
	}
	return ToResponse(item), nil
}
func (s *Service) Delete(ctx context.Context, id, actor int64) error {
	return s.repo.Delete(ctx, id, actor)
}
func (s *Service) List(ctx context.Context, page validation.Page) ([]Response, int64, error) {
	items, total, err := s.repo.List(ctx, page)
	if err != nil {
		return nil, 0, err
	}
	result := make([]Response, 0, len(items))
	for _, item := range items {
		result = append(result, ToResponse(item))
	}
	return result, total, nil
}
