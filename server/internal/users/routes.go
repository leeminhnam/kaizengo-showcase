package users

import "github.com/gin-gonic/gin"

func RegisterRoutes(api *gin.RouterGroup, controller *Controller, guard gin.HandlerFunc) {
	group := api.Group("/admin/users", guard)
	group.GET("", controller.List)
	group.GET("/:id", controller.Get)
	group.POST("", controller.Create)
	group.PATCH("/:id", controller.Update)
	group.PATCH("/:id/password", controller.Password)
	group.DELETE("/:id", controller.Delete)
}
