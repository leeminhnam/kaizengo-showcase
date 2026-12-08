package auth

import (
	"errors"
	"github.com/gin-gonic/gin"
	"showcase/internal/apperrors"
	"showcase/internal/httpx"
)

func OptionalAuthenticate(service *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		token, _ := c.Cookie(SessionCookie)
		if token != "" {
			user, err := service.Authenticate(c.Request.Context(), token)
			if err == nil {
				c.Set("principal", user)
			} else if !errors.Is(err, apperrors.SessionInvalid) {
				httpx.Error(c, err)
				return
			}
		}
		c.Next()
	}
}

func Authenticate(service *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		token, _ := c.Cookie(SessionCookie)
		user, err := service.Authenticate(c.Request.Context(), token)
		if err != nil {
			httpx.Error(c, err)
			return
		}
		c.Set("principal", user)
		c.Next()
	}
}
