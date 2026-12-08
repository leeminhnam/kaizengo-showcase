package demos

import "time"

type Response struct {
	ID           int64           `json:"id"`
	CategoryID   int64           `json:"category_id"`
	Name         string          `json:"name"`
	Slug         string          `json:"slug"`
	Description  string          `json:"description"`
	ThumbnailURL *string         `json:"thumbnail_url"`
	Type         string          `json:"type"`
	SourceURL    *string         `json:"source_url"`
	SortOrder    int             `json:"sort_order"`
	IsActive     bool            `json:"is_active"`
	CreatedAt    time.Time       `json:"created_at"`
	UpdatedAt    time.Time       `json:"updated_at"`
	Config       *ConfigResponse `json:"config"`
}
type ConfigResponse struct {
	ID               int64      `json:"id"`
	DemoID           int64      `json:"demo_id"`
	TargetURL        string     `json:"target_url"`
	HealthCheckPath  string     `json:"health_check_path"`
	ProxyTimeout     int        `json:"proxy_timeout"`
	LastCheckedAt    *time.Time `json:"last_checked_at"`
	ConnectionStatus string     `json:"connection_status"`
}

func toResponse(demo Demo) Response {
	result := Response{ID: demo.ID, CategoryID: demo.CategoryID, Name: demo.Name, Slug: demo.Slug, Description: demo.Description, ThumbnailURL: demo.ThumbnailURL, Type: demo.Type, SourceURL: demo.SourceURL, SortOrder: demo.SortOrder, IsActive: demo.IsActive, CreatedAt: demo.CreatedAt.UTC(), UpdatedAt: demo.UpdatedAt.UTC()}
	if config := demo.Config; config != nil {
		var checked *time.Time
		if config.LastCheckedAt != nil {
			utc := config.LastCheckedAt.UTC()
			checked = &utc
		}
		result.Config = &ConfigResponse{ID: config.ID, DemoID: config.DemoID, TargetURL: config.TargetURL, HealthCheckPath: config.HealthCheckPath, ProxyTimeout: config.ProxyTimeout, LastCheckedAt: checked, ConnectionStatus: config.ConnectionStatus}
	}
	return result
}
