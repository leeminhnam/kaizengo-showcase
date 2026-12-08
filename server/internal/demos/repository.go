package demos

import (
	"context"
	"errors"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"showcase/internal/apperrors"
	"time"
)

type Repository struct{ pool *pgxpool.Pool }

func NewRepository(pool *pgxpool.Pool) *Repository { return &Repository{pool: pool} }

const demoSelect = `SELECT d.id,d.category_id,d.name,d.slug,d.description,d.thumbnail_url,d.type,d.source_url,d.sort_order,d.is_active,d.created_at,d.updated_at,c.id,c.target_url,c.health_check_path,c.proxy_timeout,c.last_checked_at,c.connection_status FROM demos d LEFT JOIN demo_configs c ON c.demo_id=d.id`
const demoQuery = demoSelect + ` WHERE d.id=$1`

func scanDemo(row pgx.Row) (Demo, error) {
	var d Demo
	var configID *int64
	var target, path, status *string
	var timeout *int
	var checked *time.Time
	err := row.Scan(&d.ID, &d.CategoryID, &d.Name, &d.Slug, &d.Description, &d.ThumbnailURL, &d.Type, &d.SourceURL, &d.SortOrder, &d.IsActive, &d.CreatedAt, &d.UpdatedAt, &configID, &target, &path, &timeout, &checked, &status)
	if errors.Is(err, pgx.ErrNoRows) {
		return d, apperrors.NotFound
	}
	if err != nil {
		return d, apperrors.Unavailable
	}
	if configID != nil {
		d.Config = &DemoConfig{ID: *configID, DemoID: d.ID, TargetURL: *target, HealthCheckPath: *path, ProxyTimeout: *timeout, LastCheckedAt: checked, ConnectionStatus: *status}
	}
	return d, nil
}
func (r *Repository) FindByID(ctx context.Context, id int64) (Demo, error) {
	return scanDemo(r.pool.QueryRow(ctx, demoQuery, id))
}
func (r *Repository) UpdateThumbnail(ctx context.Context, snapshot Demo, url string) (Demo, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return Demo{}, apperrors.Unavailable
	}
	defer tx.Rollback(context.Background())
	updated, err := tx.Exec(ctx, `UPDATE demos SET thumbnail_url=$2,updated_at=GREATEST(clock_timestamp(),updated_at+INTERVAL '1 microsecond') WHERE id=$1 AND updated_at=$3 AND thumbnail_url IS NOT DISTINCT FROM $4`, snapshot.ID, url, snapshot.UpdatedAt, snapshot.ThumbnailURL)
	if err != nil {
		return Demo{}, apperrors.Unavailable
	}
	if updated.RowsAffected() != 1 {
		return Demo{}, apperrors.ResourceChanged
	}
	demo, err := scanDemo(tx.QueryRow(ctx, demoQuery, snapshot.ID))
	if err != nil {
		return Demo{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Demo{}, apperrors.Unavailable
	}
	return demo, nil
}
func (r *Repository) CanReadThumbnail(ctx context.Context, path string, admin bool) (bool, error) {
	var allowed bool
	err := r.pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM demos d JOIN categories c ON c.id=d.category_id LEFT JOIN categories p ON p.id=c.parent_id WHERE d.thumbnail_url=$1 AND ($2 OR (d.is_active AND c.is_active AND (c.parent_id IS NULL OR p.is_active))))`, path, admin).Scan(&allowed)
	if err != nil {
		return false, apperrors.Unavailable
	}
	return allowed, nil
}
func (r *Repository) ThumbnailReferenced(ctx context.Context, path string) (bool, error) {
	var referenced bool
	err := r.pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM demos WHERE thumbnail_url=$1)`, path).Scan(&referenced)
	if err != nil {
		return true, apperrors.Unavailable
	}
	return referenced, nil
}
