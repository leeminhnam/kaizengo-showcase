package auth

import (
	"github.com/gin-gonic/gin"
	"net/http"
	"showcase/internal/httpx"
	"time"
)

const SessionCookie = httpx.SessionCookie

type Controller struct {
	service      *Service
	secureCookie bool
	now          func() time.Time
}

func NewController(service *Service, secureCookie bool, now func() time.Time) *Controller {
	return &Controller{service: service, secureCookie: secureCookie, now: now}
}
func (c *Controller) Login(ctx *gin.Context) {
	if ctx.Request.URL.RawQuery != "" {
		httpx.Fail(ctx, 400, "BAD_REQUEST", "Endpoint không nhận query.")
		return
	}
	var req LoginRequest
	if !httpx.DecodeJSON(ctx, &req) {
		return
	}
	result, err := c.service.Login(ctx.Request.Context(), req)
	if err != nil {
		httpx.Error(ctx, err)
		return
	}
	http.SetCookie(ctx.Writer, &http.Cookie{Name: SessionCookie, Value: result.Token, Path: "/", HttpOnly: true, Secure: c.secureCookie, SameSite: http.SameSiteLaxMode, MaxAge: httpx.CookieMaxAge(result.ExpiresAt, c.now()), Expires: result.ExpiresAt})
	httpx.Data(ctx, 200, LoginResponse{User: result.User, ExpiresAt: result.ExpiresAt})
}
func (c *Controller) Me(ctx *gin.Context) {
	if ctx.Request.URL.RawQuery != "" {
		httpx.Fail(ctx, 400, "BAD_REQUEST", "Endpoint không nhận query.")
		return
	}
	principal, _ := ctx.Get("principal")
	httpx.Data(ctx, 200, principal)
}
func (c *Controller) Logout(ctx *gin.Context) {
	if ctx.Request.ContentLength > 0 || ctx.Request.URL.RawQuery != "" {
		httpx.Fail(ctx, 400, "BAD_REQUEST", "Endpoint không nhận body hoặc query.")
		return
	}
	token, _ := ctx.Cookie(SessionCookie)
	if err := c.service.Logout(ctx.Request.Context(), token); err != nil {
		httpx.Error(ctx, err)
		return
	}
	httpx.ClearSessionCookie(ctx, c.secureCookie)
	ctx.Status(204)
}
