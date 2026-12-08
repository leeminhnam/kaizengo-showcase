package demos

import "showcase/internal/validation"

type WriteRequest struct {
	Name         validation.Field[string]      `json:"name"`
	Slug         validation.Field[string]      `json:"slug"`
	CategoryID   validation.Field[int64]       `json:"category_id"`
	Description  validation.Field[string]      `json:"description"`
	ThumbnailURL validation.Field[string]      `json:"thumbnail_url"`
	Type         validation.Field[string]      `json:"type"`
	SourceURL    validation.Field[string]      `json:"source_url"`
	SortOrder    validation.Field[int]         `json:"sort_order"`
	IsActive     validation.Field[bool]        `json:"is_active"`
	Config       validation.Field[ConfigInput] `json:"config"`
}

func (r WriteRequest) empty() bool {
	return !r.Name.Set && !r.Slug.Set && !r.CategoryID.Set && !r.Description.Set && !r.ThumbnailURL.Set && !r.Type.Set && !r.SourceURL.Set && !r.SortOrder.Set && !r.IsActive.Set && !r.Config.Set
}

type ConfigInput struct {
	TargetURL       validation.Field[string] `json:"target_url"`
	HealthCheckPath validation.Field[string] `json:"health_check_path"`
	ProxyTimeout    validation.Field[int]    `json:"proxy_timeout"`
}

func (r ConfigInput) empty() bool {
	return !r.TargetURL.Set && !r.HealthCheckPath.Set && !r.ProxyTimeout.Set
}

type ListFilter struct {
	Page       validation.Page
	Query      string
	Type       string
	CategoryID *int64
	IsActive   *bool
}
