package demos

import (
	"context"
	"showcase/internal/apperrors"
	"showcase/internal/networkpolicy"
	"showcase/internal/storage"
	"showcase/internal/validation"
	"strings"
	"unicode/utf8"
)

func NewServiceWithPolicy(repo *Repository, store *storage.MinIO, encoder string, policy *networkpolicy.Policy) *Service {
	s := NewService(repo, store, encoder)
	if policy != nil {
		s.policy = policy
	}
	return s
}
func (s *Service) merge(d Demo, req WriteRequest, create bool) (Demo, error) {
	oldType := d.Type
	oldConfig := d.Config
	for _, field := range []struct {
		value validation.Field[string]
		dst   *string
		name  string
	}{{req.Name, &d.Name, "name"}, {req.Slug, &d.Slug, "slug"}, {req.Description, &d.Description, "description"}, {req.Type, &d.Type, "type"}} {
		if err := validation.Apply(field.value, field.dst, field.name); err != nil {
			return d, err
		}
	}
	if err := validation.Apply(req.CategoryID, &d.CategoryID, "category_id"); err != nil {
		return d, err
	}
	if err := validation.Apply(req.SortOrder, &d.SortOrder, "sort_order"); err != nil {
		return d, err
	}
	if err := validation.Apply(req.IsActive, &d.IsActive, "is_active"); err != nil {
		return d, err
	}
	validation.ApplyNullable(req.ThumbnailURL, &d.ThumbnailURL)
	if err := validation.NameSlug(&d.Name, d.Slug); err != nil {
		return d, err
	}
	if err := validation.ID(d.CategoryID, "category_id"); err != nil {
		return d, err
	}
	if err := validation.Sort(d.SortOrder); err != nil {
		return d, err
	}
	if !utf8.ValidString(d.Description) || utf8.RuneCountInString(d.Description) > 10000 {
		return d, validation.Error("description", "INVALID_LENGTH", "Mô tả tối đa 10000 ký tự.")
	}
	if d.ThumbnailURL != nil {
		if err := s.policy.Thumbnail(*d.ThumbnailURL); err != nil {
			return d, err
		}
	}
	switch d.Type {
	case "web":
		if req.SourceURL.Set && !req.SourceURL.Null {
			return d, validation.Error("source_url", "NOT_APPLICABLE", "Demo web không nhận source_url.")
		}
		d.SourceURL = nil
		fresh := create || oldType != "web" || oldConfig == nil
		if fresh && (!req.Config.Set || req.Config.Null) {
			return d, apperrors.DemoConfigRequired
		}
		if req.Config.Set && req.Config.Null {
			return d, apperrors.DemoConfigRequired
		}
		cfg := DemoConfig{HealthCheckPath: "/health", ProxyTimeout: 30, ConnectionStatus: "unknown"}
		if !fresh {
			cfg = *oldConfig
		}
		if req.Config.Set {
			input := req.Config.Value
			if input.empty() {
				return d, validation.Error("config", "EMPTY_PATCH", "Cấu hình cần ít nhất một trường.")
			}
			if err := validation.Apply(input.TargetURL, &cfg.TargetURL, "config.target_url"); err != nil {
				return d, err
			}
			if err := validation.Apply(input.HealthCheckPath, &cfg.HealthCheckPath, "config.health_check_path"); err != nil {
				return d, err
			}
			if err := validation.Apply(input.ProxyTimeout, &cfg.ProxyTimeout, "config.proxy_timeout"); err != nil {
				return d, err
			}
		}
		if err := s.policy.Target(cfg.TargetURL); err != nil {
			return d, err
		}
		if err := networkpolicy.HealthPath(cfg.HealthCheckPath); err != nil {
			return d, err
		}
		if cfg.ProxyTimeout < 5 || cfg.ProxyTimeout > 300 {
			return d, validation.Error("config.proxy_timeout", "OUT_OF_RANGE", "Timeout phải từ 5 đến 300 giây.")
		}
		if fresh || cfg.TargetURL != oldConfig.TargetURL || cfg.HealthCheckPath != oldConfig.HealthCheckPath || cfg.ProxyTimeout != oldConfig.ProxyTimeout {
			cfg.ConnectionStatus = "unknown"
			cfg.LastCheckedAt = nil
		}
		d.Config = &cfg
	case "video":
		if req.Config.Set && !req.Config.Null {
			return d, validation.Error("config", "NOT_APPLICABLE", "Demo video không nhận cấu hình web.")
		}
		d.Config = nil
		if create || oldType != "video" {
			d.SourceURL = nil
		}
		validation.ApplyNullable(req.SourceURL, &d.SourceURL)
		if d.SourceURL == nil {
			return d, validation.Error("source_url", "REQUIRED", "Demo video cần URL CDN.")
		}
		if err := s.policy.Video(*d.SourceURL); err != nil {
			return d, err
		}
	default:
		return d, validation.Error("type", "INVALID", "Loại demo chỉ nhận web hoặc video.")
	}
	return d, nil
}
func (s *Service) Create(ctx context.Context, req WriteRequest) (Response, error) {
	item, err := s.merge(Demo{SortOrder: 1, IsActive: true}, req, true)
	if err != nil {
		return Response{}, err
	}
	item, err = s.repo.Create(ctx, item)
	if err != nil {
		return Response{}, err
	}
	return toResponse(item), nil
}
func (s *Service) Update(ctx context.Context, id int64, req WriteRequest) (Response, error) {
	if req.empty() {
		return Response{}, validation.EmptyPatch()
	}
	var oldThumb *string
	item, err := s.repo.Mutate(ctx, id, func(current Demo) (Demo, error) {
		oldThumb = current.ThumbnailURL
		return s.merge(current, req, false)
	})
	if err != nil {
		return Response{}, err
	}
	if oldThumb != nil && (item.ThumbnailURL == nil || *item.ThumbnailURL != *oldThumb) {
		s.cleanupThumbnail(ctx, oldThumb)
	}
	return toResponse(item), nil
}
func (s *Service) Get(ctx context.Context, id int64) (Response, error) {
	item, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return Response{}, err
	}
	return toResponse(item), nil
}
func (s *Service) Delete(ctx context.Context, id int64) error {
	oldThumb, err := s.repo.Delete(ctx, id)
	if err != nil {
		return err
	}
	s.cleanupThumbnail(ctx, oldThumb)
	return nil
}
func (s *Service) List(ctx context.Context, filter ListFilter) ([]Response, int64, error) {
	filter.Query = strings.TrimSpace(filter.Query)
	if utf8.RuneCountInString(filter.Query) > 200 {
		return nil, 0, validation.Error("q", "INVALID_LENGTH", "Từ khóa tối đa 200 ký tự.")
	}
	items, total, err := s.repo.List(ctx, filter)
	if err != nil {
		return nil, 0, err
	}
	result := make([]Response, 0, len(items))
	for _, item := range items {
		result = append(result, toResponse(item))
	}
	return result, total, nil
}
