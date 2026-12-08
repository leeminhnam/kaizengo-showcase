package categories

import "time"

type Category struct {
	ID        int64
	Name      string
	Slug      string
	ParentID  *int64
	SortOrder int
	IsActive  bool
	CreatedAt time.Time
	UpdatedAt time.Time
}
