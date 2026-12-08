package users

import (
	"github.com/gin-gonic/gin"
	"showcase/internal/apperrors"
	"showcase/internal/httpx"
	"strconv"
)

type Controller struct {
	service      *Service
	secureCookie bool
}

func NewController(service *Service, secureCookie bool) *Controller {
	return &Controller{service: service, secureCookie: secureCookie}
}
func principal(ctx *gin.Context) (Response, bool) {
	value, _ := ctx.Get("principal")
	user, ok := value.(Response)
	if !ok {
		httpx.Error(ctx, apperrors.SessionInvalid)
	}
	return user, ok
}
func (c *Controller) List(ctx *gin.Context) {
	query, ok := httpx.Query(ctx, "page", "page_size")
	if !ok || !httpx.NoBody(ctx) {
		return
	}
	page, ok := httpx.Pagination(ctx, query)
	if !ok {
		return
	}
	items, total, err := c.service.List(ctx.Request.Context(), page)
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
	var req CreateRequest
	if !httpx.DecodeJSON(ctx, &req) {
		return
	}
	item, err := c.service.Create(ctx.Request.Context(), req)
	if err != nil {
		httpx.Error(ctx, err)
		return
	}
	ctx.Header("Location", "/api/v1/admin/users/"+strconv.FormatInt(item.ID, 10))
	httpx.Data(ctx, 201, item)
}
func (c *Controller) Update(ctx *gin.Context) {
	id, ok := httpx.ID(ctx)
	if !ok {
		return
	}
	actor, ok := principal(ctx)
	if !ok {
		return
	}
	if _, ok := httpx.Query(ctx); !ok {
		return
	}
	var req PatchRequest
	if !httpx.DecodeJSON(ctx, &req) {
		return
	}
	item, err := c.service.Update(ctx.Request.Context(), id, actor.ID, req)
	if err != nil {
		httpx.Error(ctx, err)
		return
	}
	if id == actor.ID && !item.UpdatedAt.Equal(actor.UpdatedAt) {
		httpx.ClearSessionCookie(ctx, c.secureCookie)
	}
	httpx.Data(ctx, 200, item)
}
func (c *Controller) Password(ctx *gin.Context) {
	id, ok := httpx.ID(ctx)
	if !ok {
		return
	}
	actor, ok := principal(ctx)
	if !ok {
		return
	}
	if _, ok := httpx.Query(ctx); !ok {
		return
	}
	var req PasswordRequest
	if !httpx.DecodeJSON(ctx, &req) {
		return
	}
	if err := c.service.ChangePassword(ctx.Request.Context(), id, actor.ID, req); err != nil {
		httpx.Error(ctx, err)
		return
	}
	if id == actor.ID {
		httpx.ClearSessionCookie(ctx, c.secureCookie)
	}
	ctx.Status(204)
}
func (c *Controller) Delete(ctx *gin.Context) {
	id, ok := httpx.ID(ctx)
	if !ok {
		return
	}
	actor, ok := principal(ctx)
	if !ok {
		return
	}
	if _, ok := httpx.Query(ctx); !ok || !httpx.NoBody(ctx) {
		return
	}
	if err := c.service.Delete(ctx.Request.Context(), id, actor.ID); err != nil {
		httpx.Error(ctx, err)
		return
	}
	ctx.Status(204)
}
