package demos

import (
	"context"
	"errors"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
	"showcase/internal/apperrors"
	"showcase/internal/httpx"
	"showcase/internal/validation"
	"strings"
	"unicode/utf8"
)

const publicVisible = ` d.is_active AND EXISTS(SELECT 1 FROM categories cat LEFT JOIN categories parent ON parent.id=cat.parent_id WHERE cat.id=d.category_id AND cat.is_active AND (cat.parent_id IS NULL OR parent.is_active))`

type PublicResponse struct {
	ID           int64   `json:"id"`
	CategoryID   int64   `json:"category_id"`
	Name         string  `json:"name"`
	Slug         string  `json:"slug"`
	Description  string  `json:"description"`
	ThumbnailURL *string `json:"thumbnail_url"`
	Type         string  `json:"type"`
	SortOrder    int     `json:"sort_order"`
	SourceURL    *string `json:"source_url"`
	EmbedURL     *string `json:"embed_url"`
}

func (s *Service) publicResponse(d Demo) PublicResponse {
	result := PublicResponse{ID: d.ID, CategoryID: d.CategoryID, Name: d.Name, Slug: d.Slug, Description: d.Description, ThumbnailURL: d.ThumbnailURL, Type: d.Type, SortOrder: d.SortOrder, SourceURL: d.SourceURL}
	if d.Type == "web" && d.Config != nil {
		value := "/demo/" + d.Slug + "/"
		result.EmbedURL = &value
	}
	return result
}
func (r *Repository) PublicBySlug(ctx context.Context, slug string) (Demo, error) {
	return scanDemo(r.pool.QueryRow(ctx, demoSelect+` WHERE d.slug=$1 AND `+publicVisible, slug))
}
func (r *Repository) PublicList(ctx context.Context, page validation.Page, q, kind, category string) ([]Demo, int64, error) {
	var categoryID *int64
	if category != "" {
		var id int64
		err := r.pool.QueryRow(ctx, `SELECT cat.id FROM categories cat LEFT JOIN categories parent ON parent.id=cat.parent_id WHERE cat.slug=$1 AND cat.is_active AND (cat.parent_id IS NULL OR parent.is_active)`, category).Scan(&id)
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, 0, apperrors.NotFound
		}
		if err != nil {
			return nil, 0, apperrors.Unavailable
		}
		categoryID = &id
	}
	pattern := ""
	if q != "" {
		pattern = "%" + strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`).Replace(q) + "%"
	}
	where := ` WHERE ` + publicVisible + ` AND ($1::text='' OR d.name ILIKE $1 ESCAPE '\' OR d.description ILIKE $1 ESCAPE '\') AND ($2::text='' OR d.type=$2) AND ($3::bigint IS NULL OR d.category_id=$3 OR d.category_id IN(SELECT id FROM categories WHERE parent_id=$3))`
	var total int64
	if err := r.pool.QueryRow(ctx, `SELECT count(*) FROM demos d`+where, pattern, kind, categoryID).Scan(&total); err != nil {
		return nil, 0, apperrors.Unavailable
	}
	rows, err := r.pool.Query(ctx, demoSelect+where+` ORDER BY d.sort_order,d.id LIMIT $4 OFFSET $5`, pattern, kind, categoryID, page.Size, page.Offset())
	if err != nil {
		return nil, 0, apperrors.Unavailable
	}
	defer rows.Close()
	items := make([]Demo, 0)
	for rows.Next() {
		item, err := scanDemo(rows)
		if err != nil {
			return nil, 0, err
		}
		items = append(items, item)
	}
	if rows.Err() != nil {
		return nil, 0, apperrors.Unavailable
	}
	return items, total, nil
}
func (s *Service) PublicList(ctx context.Context, page validation.Page, q, kind, category string) ([]PublicResponse, int64, error) {
	q = strings.TrimSpace(q)
	if utf8.RuneCountInString(q) > 200 {
		return nil, 0, validation.Error("q", "INVALID_LENGTH", "Từ khóa tối đa 200 ký tự.")
	}
	items, total, err := s.repo.PublicList(ctx, page, q, kind, category)
	if err != nil {
		return nil, 0, err
	}
	result := make([]PublicResponse, 0, len(items))
	for _, item := range items {
		result = append(result, s.publicResponse(item))
	}
	return result, total, nil
}
func (c *Controller) PublicList(ctx *gin.Context) {
	q, ok := httpx.Query(ctx, "q", "type", "category", "page", "page_size")
	if !ok || !httpx.NoBody(ctx) {
		return
	}
	page, ok := httpx.Pagination(ctx, q)
	if !ok {
		return
	}
	kind := q.Get("type")
	if _, exists := q["type"]; exists && kind != "web" && kind != "video" {
		httpx.Error(ctx, validation.Error("type", "INVALID", "Loại phải là web hoặc video."))
		return
	}
	items, total, err := c.service.PublicList(ctx.Request.Context(), page, q.Get("q"), kind, q.Get("category"))
	if err != nil {
		httpx.Error(ctx, err)
		return
	}
	httpx.PageData(ctx, items, page, total)
}
func (s *Service) PublicGet(ctx context.Context, slug string) (PublicResponse, error) {
	item, err := s.repo.PublicBySlug(ctx, slug)
	if err != nil {
		return PublicResponse{}, err
	}
	return s.publicResponse(item), nil
}
func (c *Controller) PublicGet(ctx *gin.Context) {
	if _, ok := httpx.Query(ctx); !ok || !httpx.NoBody(ctx) {
		return
	}
	item, err := c.service.PublicGet(ctx.Request.Context(), ctx.Param("slug"))
	if err != nil {
		httpx.Error(ctx, err)
		return
	}
	httpx.Data(ctx, 200, item)
}
func RegisterPublicRoutes(api *gin.RouterGroup, c *Controller) {
	api.GET("/demos", c.PublicList)
	api.GET("/demos/:slug", c.PublicGet)
}
