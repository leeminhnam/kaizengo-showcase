package demos

import "github.com/gin-gonic/gin"

func RegisterRoutes(api *gin.RouterGroup, root *gin.Engine, controller *Controller, requireAdmin, optionalAdmin gin.HandlerFunc) {
	group := api.Group("/admin/demos", requireAdmin)
	group.GET("", controller.List)
	group.GET("/:id", controller.Get)
	group.POST("", controller.Create)
	group.POST("/discover", controller.Discover)
	group.POST("/health-check", controller.HealthCheckPreview)
	group.PATCH("/:id", controller.Update)
	group.DELETE("/:id", controller.Delete)
	group.POST("/:id/thumbnail", controller.UploadThumbnail)
	group.POST("/:id/health-check", controller.HealthCheck)
	group.POST("/:id/thumbnail/generate", controller.GenerateThumbnail)
	root.GET("/media/thumbnails/:key", optionalAdmin, controller.Thumbnail)
	root.HEAD("/media/thumbnails/:key", optionalAdmin, controller.Thumbnail)
}
