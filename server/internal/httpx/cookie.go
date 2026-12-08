package httpx

import (
	"github.com/gin-gonic/gin"
	"net/http"
	"time"
)

const SessionCookie = "kaizengo_admin_session"

func ClearSessionCookie(ctx *gin.Context, secure bool) {
	http.SetCookie(ctx.Writer, &http.Cookie{Name: SessionCookie, Path: "/", HttpOnly: true, Secure: secure, SameSite: http.SameSiteLaxMode, MaxAge: -1, Expires: time.Unix(1, 0).UTC()})
}
