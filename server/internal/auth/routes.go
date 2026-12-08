package auth

import "github.com/gin-gonic/gin"

func RegisterRoutes(api *gin.RouterGroup, controller *Controller, service *Service) {
	group := api.Group("/auth")
	group.POST("/login", controller.Login)
	group.GET("/me", Authenticate(service), controller.Me)
	group.POST("/logout", controller.Logout)
}
