package demos

import "time"

type Demo struct {
	ID           int64
	CategoryID   int64
	Name         string
	Slug         string
	Description  string
	ThumbnailURL *string
	Type         string
	SourceURL    *string
	SortOrder    int
	IsActive     bool
	CreatedAt    time.Time
	UpdatedAt    time.Time
	Config       *DemoConfig
}
type DemoConfig struct {
	ID               int64
	DemoID           int64
	TargetURL        string
	HealthCheckPath  string
	ProxyTimeout     int
	LastCheckedAt    *time.Time
	ConnectionStatus string
}
