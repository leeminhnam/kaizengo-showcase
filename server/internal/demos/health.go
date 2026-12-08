package demos

import (
	"context"
	"errors"
	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
	"io"
	"net/http"
	"net/url"
	"showcase/internal/apperrors"
	"showcase/internal/httpx"
	"showcase/internal/networkpolicy"
	"showcase/internal/validation"
	"time"
)

type HealthResult struct {
	DemoID           int64     `json:"demo_id"`
	ConnectionStatus string    `json:"connection_status"`
	LastCheckedAt    time.Time `json:"last_checked_at"`
	HTTPStatus       *int      `json:"http_status"`
	ReasonCode       string    `json:"reason_code"`
	policyDenied     bool
}

func probeConnection(ctx context.Context, client *http.Client, cfg DemoConfig, now func() time.Time) HealthResult {
	result := HealthResult{ConnectionStatus: "offline", ReasonCode: "CONNECTION_FAILED"}
	ctx, cancel := context.WithTimeout(ctx, time.Duration(cfg.ProxyTimeout)*time.Second)
	defer cancel()
	target, err := url.Parse(cfg.TargetURL)
	if err != nil {
		result.LastCheckedAt = now().UTC()
		return result
	}
	path, _ := url.Parse(cfg.HealthCheckPath)
	target = target.ResolveReference(path)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, target.String(), nil)
	if err != nil {
		result.LastCheckedAt = now().UTC()
		return result
	}
	res, err := client.Do(req)
	if err == nil {
		result.HTTPStatus = &res.StatusCode
		_, readErr := io.Copy(io.Discard, io.LimitReader(res.Body, 64*1024))
		res.Body.Close()
		switch {
		case readErr != nil:
			err = readErr
		case res.StatusCode >= 200 && res.StatusCode < 300:
			result.ConnectionStatus = "online"
			result.ReasonCode = "OK"
		case res.StatusCode >= 300 && res.StatusCode < 400:
			result.ReasonCode = "REDIRECT_NOT_FOLLOWED"
		default:
			result.ReasonCode = "HTTP_ERROR"
		}
	}
	if errors.Is(err, context.DeadlineExceeded) || errors.Is(ctx.Err(), context.DeadlineExceeded) {
		result.ConnectionStatus = "offline"
		result.ReasonCode = "TIMEOUT"
	}
	result.policyDenied = errors.Is(err, apperrors.TargetNotAllowed)
	result.LastCheckedAt = now().UTC()
	return result
}
func (s *Service) HealthCheck(ctx context.Context, id int64) (HealthResult, error) {
	select {
	case s.checks <- struct{}{}:
		defer func() { <-s.checks }()
	default:
		return HealthResult{}, apperrors.HealthBusy
	}
	snapshot, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return HealthResult{}, err
	}
	if snapshot.Type != "web" || snapshot.Config == nil {
		return HealthResult{}, validation.Error("type", "DEMO_TYPE_NOT_SUPPORTED", "Chỉ kiểm tra kết nối demo web có cấu hình.")
	}
	if err := s.policy.Target(snapshot.Config.TargetURL); err != nil {
		return HealthResult{}, err
	}
	if err := networkpolicy.HealthPath(snapshot.Config.HealthCheckPath); err != nil {
		return HealthResult{}, err
	}
	result := probeConnection(ctx, s.policy.Client("target"), *snapshot.Config, time.Now)
	if result.policyDenied {
		return HealthResult{}, apperrors.TargetNotAllowed
	}
	result.DemoID = id
	if ctx.Err() != nil {
		return HealthResult{}, ctx.Err()
	}
	if err := s.repo.SaveHealth(ctx, snapshot, result); err != nil {
		return HealthResult{}, err
	}
	return result, nil
}
func (r *Repository) SaveHealth(ctx context.Context, snapshot Demo, result HealthResult) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return apperrors.Unavailable
	}
	defer tx.Rollback(context.Background())
	var current time.Time
	if err := tx.QueryRow(ctx, `SELECT updated_at FROM demos WHERE id=$1 FOR UPDATE`, snapshot.ID).Scan(&current); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return apperrors.ResourceChanged
		}
		return apperrors.Unavailable
	}
	if !current.Equal(snapshot.UpdatedAt) || snapshot.Config == nil {
		return apperrors.ResourceChanged
	}
	cfg := snapshot.Config
	tag, err := tx.Exec(ctx, `UPDATE demo_configs SET connection_status=$2,last_checked_at=$3 WHERE demo_id=$1 AND id=$4 AND target_url=$5 AND health_check_path=$6 AND proxy_timeout=$7`, snapshot.ID, result.ConnectionStatus, result.LastCheckedAt.UTC(), cfg.ID, cfg.TargetURL, cfg.HealthCheckPath, cfg.ProxyTimeout)
	if err != nil {
		return apperrors.Unavailable
	}
	if tag.RowsAffected() != 1 {
		return apperrors.ResourceChanged
	}
	if err := tx.Commit(ctx); err != nil {
		return apperrors.Unavailable
	}
	return nil
}
type HealthCheckPreviewRequest struct {
	TargetURL       string `json:"target_url"`
	HealthCheckPath string `json:"health_check_path"`
	ProxyTimeout    int    `json:"proxy_timeout"`
}

func (s *Service) HealthCheckPreview(ctx context.Context, req HealthCheckPreviewRequest) (HealthResult, error) {
	select {
	case s.checks <- struct{}{}:
		defer func() { <-s.checks }()
	default:
		return HealthResult{}, apperrors.HealthBusy
	}
	cfg := DemoConfig{
		TargetURL:       req.TargetURL,
		HealthCheckPath: req.HealthCheckPath,
		ProxyTimeout:    req.ProxyTimeout,
	}
	if cfg.HealthCheckPath == "" {
		cfg.HealthCheckPath = "/"
	}
	if cfg.ProxyTimeout == 0 {
		cfg.ProxyTimeout = 10
	}
	if cfg.ProxyTimeout < 5 || cfg.ProxyTimeout > 300 {
		return HealthResult{}, validation.Error("proxy_timeout", "OUT_OF_RANGE", "Timeout phải từ 5 đến 300 giây.")
	}
	if err := s.policy.Target(cfg.TargetURL); err != nil {
		return HealthResult{}, err
	}
	if err := networkpolicy.HealthPath(cfg.HealthCheckPath); err != nil {
		return HealthResult{}, err
	}
	result := probeConnection(ctx, s.policy.Client("target"), cfg, time.Now)
	if result.policyDenied {
		return HealthResult{}, apperrors.TargetNotAllowed
	}
	return result, nil
}
func (c *Controller) HealthCheckPreview(ctx *gin.Context) {
	if _, ok := httpx.Query(ctx); !ok {
		return
	}
	var req HealthCheckPreviewRequest
	if !httpx.DecodeJSON(ctx, &req) {
		return
	}
	result, err := c.service.HealthCheckPreview(ctx.Request.Context(), req)
	if err != nil {
		httpx.Error(ctx, err)
		return
	}
	httpx.Data(ctx, 200, result)
}
func (c *Controller) HealthCheck(ctx *gin.Context) {
	id, ok := httpx.ID(ctx)
	if !ok {
		return
	}
	if _, ok := httpx.Query(ctx); !ok || !httpx.NoBody(ctx) {
		return
	}
	result, err := c.service.HealthCheck(ctx.Request.Context(), id)
	if err != nil {
		httpx.Error(ctx, err)
		return
	}
	httpx.Data(ctx, 200, result)
}
