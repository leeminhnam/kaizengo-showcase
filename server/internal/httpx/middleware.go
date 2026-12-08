package httpx

import (
	"github.com/gin-gonic/gin"
	"net/url"
	"strings"
)

func refererFromDemo(raw string) bool {
	if raw == "" {
		return false
	}
	u, err := url.Parse(raw)
	return err == nil && (u.Path == "/demo" || strings.HasPrefix(u.Path, "/demo/"))
}

func Origin(allowed []string) gin.HandlerFunc {
	origins := make(map[string]bool, len(allowed))
	for _, origin := range allowed {
		origins[origin] = true
	}
	return func(c *gin.Context) {
		if strings.HasPrefix(c.Request.URL.Path, "/api/v1/admin/") && refererFromDemo(c.Request.Header.Get("Referer")) {
			Fail(c, 403, "ORIGIN_NOT_ALLOWED", "Nguồn yêu cầu không được cho phép.")
			return
		}
		switch c.Request.Method {
		case "POST", "PATCH", "DELETE":
			values := c.Request.Header.Values("Origin")
			if len(values) != 1 || !origins[values[0]] || refererFromDemo(c.Request.Header.Get("Referer")) {
				Fail(c, 403, "ORIGIN_NOT_ALLOWED", "Nguồn yêu cầu không được cho phép.")
				return
			}
		}
		c.Next()
	}
}
func NoStore() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Header("Cache-Control", "no-store")
		c.Header("X-Content-Type-Options", "nosniff")
		c.Next()
	}
}
func Recovery() gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			if recover() != nil {
				Fail(c, 500, "INTERNAL_ERROR", "Đã xảy ra lỗi hệ thống.")
			}
		}()
		c.Next()
	}
}
