package categories

import "github.com/gin-gonic/gin"

func RegisterRoutes(api *gin.RouterGroup, c *Controller, guard gin.HandlerFunc) {
	group := api.Group("/admin/categories", guard)
	group.GET("", c.List)
	group.GET("/:id", c.Get)
	group.POST("", c.Create)
	group.PATCH("/:id", c.Update)
	group.DELETE("/:id", c.Delete)
}
