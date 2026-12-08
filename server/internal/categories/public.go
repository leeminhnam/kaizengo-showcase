package categories

import (
	"context"
	"github.com/gin-gonic/gin"
	"showcase/internal/apperrors"
	"showcase/internal/httpx"
)

type PublicResponse struct {
	ID        int64  `json:"id"`
	Name      string `json:"name"`
	Slug      string `json:"slug"`
	ParentID  *int64 `json:"parent_id"`
	SortOrder int    `json:"sort_order"`
}

func (r *Repository) PublicList(ctx context.Context) ([]PublicResponse, error) {
	rows, err := r.pool.Query(ctx, `SELECT c.id,c.name,c.slug,c.parent_id,c.sort_order FROM categories c LEFT JOIN categories p ON p.id=c.parent_id WHERE c.is_active AND (c.parent_id IS NULL OR p.is_active) ORDER BY COALESCE(p.sort_order,c.sort_order),COALESCE(c.parent_id,c.id),(c.parent_id IS NOT NULL),c.sort_order,c.id`)
	if err != nil {
		return nil, apperrors.Unavailable
	}
	defer rows.Close()
	items := make([]PublicResponse, 0)
	for rows.Next() {
		var item PublicResponse
		if err := rows.Scan(&item.ID, &item.Name, &item.Slug, &item.ParentID, &item.SortOrder); err != nil {
			return nil, apperrors.Unavailable
		}
		items = append(items, item)
	}
	if rows.Err() != nil {
		return nil, apperrors.Unavailable
	}
	return items, nil
}
func (s *Service) PublicList(ctx context.Context) ([]PublicResponse, error) {
	return s.repo.PublicList(ctx)
}
func (c *Controller) PublicList(ctx *gin.Context) {
	if _, ok := httpx.Query(ctx); !ok || !httpx.NoBody(ctx) {
		return
	}
	items, err := c.service.PublicList(ctx.Request.Context())
	if err != nil {
		httpx.Error(ctx, err)
		return
	}
	httpx.Data(ctx, 200, items)
}
func RegisterPublicRoutes(api *gin.RouterGroup, c *Controller) { api.GET("/categories", c.PublicList) }
