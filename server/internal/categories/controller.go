package categories

import (
	"github.com/gin-gonic/gin"
	"showcase/internal/httpx"
	"strconv"
)

type Controller struct{ service *Service }

func NewController(service *Service) *Controller { return &Controller{service: service} }
func (c *Controller) List(ctx *gin.Context) {
	if _, ok := httpx.Query(ctx); !ok || !httpx.NoBody(ctx) {
		return
	}
	items, err := c.service.List(ctx.Request.Context())
	if err != nil {
		httpx.Error(ctx, err)
		return
	}
	httpx.Data(ctx, 200, items)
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
	ctx.Header("Location", "/api/v1/admin/categories/"+strconv.FormatInt(item.ID, 10))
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
