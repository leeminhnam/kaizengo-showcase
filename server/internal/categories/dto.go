package categories

import (
	"showcase/internal/validation"
	"time"
)

type WriteRequest struct {
	Name      validation.Field[string] `json:"name"`
	Slug      validation.Field[string] `json:"slug"`
	ParentID  validation.Field[int64]  `json:"parent_id"`
	SortOrder validation.Field[int]    `json:"sort_order"`
	IsActive  validation.Field[bool]   `json:"is_active"`
}

func (r WriteRequest) empty() bool {
	return !r.Name.Set && !r.Slug.Set && !r.ParentID.Set && !r.SortOrder.Set && !r.IsActive.Set
}

type Response struct {
	ID        int64     `json:"id"`
	Name      string    `json:"name"`
	Slug      string    `json:"slug"`
	ParentID  *int64    `json:"parent_id"`
	SortOrder int       `json:"sort_order"`
	IsActive  bool      `json:"is_active"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

func toResponse(c Category) Response {
	return Response{ID: c.ID, Name: c.Name, Slug: c.Slug, ParentID: c.ParentID, SortOrder: c.SortOrder, IsActive: c.IsActive, CreatedAt: c.CreatedAt.UTC(), UpdatedAt: c.UpdatedAt.UTC()}
}
