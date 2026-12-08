package categories

import (
	"context"
	"showcase/internal/validation"
)

type Service struct{ repo *Repository }

func NewService(repo *Repository) *Service { return &Service{repo: repo} }
func merge(current Category, req WriteRequest) (Category, error) {
	for _, item := range []struct {
		field validation.Field[string]
		dst   *string
		name  string
	}{{req.Name, &current.Name, "name"}, {req.Slug, &current.Slug, "slug"}} {
		if err := validation.Apply(item.field, item.dst, item.name); err != nil {
			return current, err
		}
	}
	if err := validation.Apply(req.SortOrder, &current.SortOrder, "sort_order"); err != nil {
		return current, err
	}
	if err := validation.Apply(req.IsActive, &current.IsActive, "is_active"); err != nil {
		return current, err
	}
	validation.ApplyNullable(req.ParentID, &current.ParentID)
	if err := validation.NameSlug(&current.Name, current.Slug); err != nil {
		return current, err
	}
	if current.Slug == "all" {
		return current, validation.Error("slug", "RESERVED", "Slug all được dành cho bộ lọc.")
	}
	if err := validation.Sort(current.SortOrder); err != nil {
		return current, err
	}
	if current.ParentID != nil {
		if err := validation.ID(*current.ParentID, "parent_id"); err != nil {
			return current, err
		}
	}
	return current, nil
}
func (s *Service) List(ctx context.Context) ([]Response, error) {
	items, err := s.repo.List(ctx)
	if err != nil {
		return nil, err
	}
	result := make([]Response, 0, len(items))
	for _, item := range items {
		result = append(result, toResponse(item))
	}
	return result, nil
}
func (s *Service) Get(ctx context.Context, id int64) (Response, error) {
	item, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return Response{}, err
	}
	return toResponse(item), nil
}
func (s *Service) Create(ctx context.Context, req WriteRequest) (Response, error) {
	item, err := merge(Category{SortOrder: 1, IsActive: true}, req)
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
	item, err := s.repo.Mutate(ctx, id, func(current Category) (Category, error) { return merge(current, req) })
	if err != nil {
		return Response{}, err
	}
	return toResponse(item), nil
}
func (s *Service) Delete(ctx context.Context, id int64) error { return s.repo.Delete(ctx, id) }
