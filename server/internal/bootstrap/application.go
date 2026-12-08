package bootstrap

import (
	"context"
	"errors"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
	"net/http"
	"os/exec"
	"showcase/internal/auth"
	"showcase/internal/categories"
	"showcase/internal/config"
	"showcase/internal/database"
	"showcase/internal/demos"
	"showcase/internal/httpx"
	"showcase/internal/storage"
	"showcase/internal/users"
	"time"
)

type Application struct {
	Pool    *pgxpool.Pool
	Store   *storage.MinIO
	Auth    *auth.Service
	Handler http.Handler
}

func New(ctx context.Context, cfg config.Config) (*Application, error) {
	encoder, err := exec.LookPath(cfg.CWebPPath)
	if err != nil {
		return nil, errors.New("cwebp encoder is not available")
	}
	pool, err := database.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		return nil, err
	}
	store, err := storage.NewMinIO(cfg.MinIOEndpoint, cfg.MinIOAccessKey, cfg.MinIOSecretKey, cfg.MinIOBucket, cfg.MinIOSecure)
	if err != nil {
		pool.Close()
		return nil, err
	}
	service, err := auth.NewService(users.NewRepository(pool), cfg.JWTSecret, time.Now)
	if err != nil {
		pool.Close()
		return nil, err
	}
	gin.SetMode(gin.ReleaseMode)
	router := gin.New()
	if err := router.SetTrustedProxies(cfg.TrustedProxies); err != nil {
		pool.Close()
		return nil, errors.New("invalid trusted proxy configuration")
	}
	router.Use(httpx.NoStore(), httpx.Recovery(), httpx.Origin(cfg.AllowedOrigins))
	api := router.Group("/api/v1")
	auth.RegisterRoutes(api, auth.NewController(service, cfg.Environment == "production", time.Now), service)
	guard := auth.Authenticate(service)
	categories.RegisterRoutes(api, categories.NewController(categories.NewService(categories.NewRepository(pool))), guard)
	users.RegisterRoutes(api, users.NewController(users.NewService(users.NewRepository(pool)), cfg.Environment == "production"), guard)
	demoService := demos.NewServiceWithPolicy(demos.NewRepository(pool), store, encoder, cfg.DemoPolicy)
	demoService.SetMediaTools(demos.DefaultMediaTools())
	demos.RegisterRoutes(api, router, demos.NewController(demoService), guard, auth.OptionalAuthenticate(service))
	demos.RegisterPublicRoutes(api, demos.NewController(demoService))
	categories.RegisterPublicRoutes(api, categories.NewController(categories.NewService(categories.NewRepository(pool))))
	router.GET("/healthz", func(c *gin.Context) { c.Status(200) })
	router.GET("/readyz", func(c *gin.Context) {
		ctx, cancel := context.WithTimeout(c.Request.Context(), 3*time.Second)
		defer cancel()
		if pool.Ping(ctx) != nil || store.Check(ctx) != nil {
			httpx.Fail(c, 503, "SERVICE_UNAVAILABLE", "Dịch vụ chưa sẵn sàng.")
			return
		}
		c.Status(200)
	})
	router.NoRoute(func(c *gin.Context) { httpx.Fail(c, 404, "NOT_FOUND", "Không tìm thấy tài nguyên.") })
	return &Application{Pool: pool, Store: store, Auth: service, Handler: demoService.ProxyHandler(router)}, nil
}
func CheckHealth(ctx context.Context, url string) error {
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return errors.New("invalid health URL")
	}
	client := http.Client{Timeout: 3 * time.Second}
	response, err := client.Do(request)
	if err != nil {
		return errors.New("health request failed")
	}
	defer response.Body.Close()
	if response.StatusCode != 200 {
		return errors.New("service not ready")
	}
	return nil
}
