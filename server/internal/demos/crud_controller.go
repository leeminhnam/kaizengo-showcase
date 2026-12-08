package demos

import (
	"github.com/gin-gonic/gin"
	"showcase/internal/httpx"
	"showcase/internal/validation"
	"strconv"
)

func (c *Controller) List(ctx *gin.Context) {
	query, ok := httpx.Query(ctx, "q", "type", "category_id", "is_active", "page", "page_size")
	if !ok || !httpx.NoBody(ctx) {
		return
	}
	page, ok := httpx.Pagination(ctx, query)
	if !ok {
		return
	}
	filter := ListFilter{Page: page, Query: query.Get("q")}
	if value, exists := query["type"]; exists {
		if value[0] != "web" && value[0] != "video" {
			httpx.Error(ctx, validation.Error("type", "INVALID", "Loại phải là web hoặc video."))
			return
		}
		filter.Type = value[0]
	}
	if value, exists := query["category_id"]; exists {
		id, err := strconv.ParseInt(value[0], 10, 64)
		if err != nil || validation.ID(id, "category_id") != nil {
			httpx.Error(ctx, validation.Error("category_id", "INVALID", "ID danh mục không hợp lệ."))
			return
		}
		filter.CategoryID = &id
	}
	if value, exists := query["is_active"]; exists {
		if value[0] != "true" && value[0] != "false" {
			httpx.Error(ctx, validation.Error("is_active", "INVALID", "Trạng thái chỉ nhận true hoặc false."))
			return
		}
		active := value[0] == "true"
		filter.IsActive = &active
	}
	items, total, err := c.service.List(ctx.Request.Context(), filter)
	if err != nil {
		httpx.Error(ctx, err)
		return
	}
	httpx.PageData(ctx, items, page, total)
}
func (c *Controller) Get(ctx *gin.Context) {
	id, ok := httpx.ID(ctx)
	if !ok {
		return
	}
	if _, ok := httpx.Query(ctx); !ok || !httpx.NoBody(ctx) {
		return
	}
	item, err := c.service.Get(ctx.Request.Context(), id)
	if err != nil {
		httpx.Error(ctx, err)
		return
	}
	httpx.Data(ctx, 200, item)
}
func (c *Controller) Create(ctx *gin.Context) {
	if _, ok := httpx.Query(ctx); !ok {
		return
	}
	var req WriteRequest
	if !httpx.DecodeJSON(ctx, &req) {
		return
	}
	item, err := c.service.Create(ctx.Request.Context(), req)
	if err != nil {
		httpx.Error(ctx, err)
		return
	}
	ctx.Header("Location", "/api/v1/admin/demos/"+strconv.FormatInt(item.ID, 10))
	httpx.Data(ctx, 201, item)
}
func (c *Controller) Update(ctx *gin.Context) {
	id, ok := httpx.ID(ctx)
	if !ok {
		return
	}
	if _, ok := httpx.Query(ctx); !ok {
		return
	}
	var req WriteRequest
	if !httpx.DecodeJSON(ctx, &req) {
		return
	}
	item, err := c.service.Update(ctx.Request.Context(), id, req)
	if err != nil {
		httpx.Error(ctx, err)
		return
	}
	httpx.Data(ctx, 200, item)
}
func (c *Controller) Delete(ctx *gin.Context) {
	id, ok := httpx.ID(ctx)
	if !ok {
		return
	}
	if _, ok := httpx.Query(ctx); !ok || !httpx.NoBody(ctx) {
		return
	}
	if err := c.service.Delete(ctx.Request.Context(), id); err != nil {
		httpx.Error(ctx, err)
		return
	}
	ctx.Status(204)
}
