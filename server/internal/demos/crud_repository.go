package demos

import (
	"context"
	"errors"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"showcase/internal/apperrors"
	"showcase/internal/validation"
	"strings"
)

func writeError(err error) error {
	var pg *pgconn.PgError
	if errors.As(err, &pg) {
		if pg.Code == "23505" {
			return apperrors.SlugExists
		}
		if pg.Code == "23503" {
			return validation.Error("category_id", "NOT_FOUND", "Danh mục không tồn tại.")
		}
	}
	return apperrors.Unavailable
}
func saveConfig(ctx context.Context, tx pgx.Tx, id int64, cfg *DemoConfig) error {
	if cfg == nil {
		if _, err := tx.Exec(ctx, `DELETE FROM demo_configs WHERE demo_id=$1`, id); err != nil {
			return writeError(err)
		}
		return nil
	}
	_, err := tx.Exec(ctx, `INSERT INTO demo_configs(demo_id,target_url,health_check_path,proxy_timeout,last_checked_at,connection_status) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(demo_id) DO UPDATE SET target_url=EXCLUDED.target_url,health_check_path=EXCLUDED.health_check_path,proxy_timeout=EXCLUDED.proxy_timeout,last_checked_at=EXCLUDED.last_checked_at,connection_status=EXCLUDED.connection_status`, id, cfg.TargetURL, cfg.HealthCheckPath, cfg.ProxyTimeout, cfg.LastCheckedAt, cfg.ConnectionStatus)
	if err != nil {
		return writeError(err)
	}
	return nil
}
func (r *Repository) Create(ctx context.Context, d Demo) (Demo, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return Demo{}, apperrors.Unavailable
	}
	defer tx.Rollback(context.Background())
	var id int64
	if err := tx.QueryRow(ctx, `INSERT INTO demos(category_id,name,slug,description,thumbnail_url,type,source_url,sort_order,is_active) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`, d.CategoryID, d.Name, d.Slug, d.Description, d.ThumbnailURL, d.Type, d.SourceURL, d.SortOrder, d.IsActive).Scan(&id); err != nil {
		return Demo{}, writeError(err)
	}
	if err := saveConfig(ctx, tx, id, d.Config); err != nil {
		return Demo{}, err
	}
	result, err := scanDemo(tx.QueryRow(ctx, demoQuery, id))
	if err != nil {
		return Demo{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Demo{}, writeError(err)
	}
	return result, nil
}
func (r *Repository) Mutate(ctx context.Context, id int64, change func(Demo) (Demo, error)) (Demo, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return Demo{}, apperrors.Unavailable
	}
	defer tx.Rollback(context.Background())
	// A joined SELECT waiting on a row lock can retain a stale config snapshot.
	// Lock first, then read both records with a fresh READ COMMITTED statement.
	var lockedID int64
	if err := tx.QueryRow(ctx, `SELECT id FROM demos WHERE id=$1 FOR UPDATE`, id).Scan(&lockedID); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return Demo{}, apperrors.NotFound
		}
		return Demo{}, apperrors.Unavailable
	}
	current, err := scanDemo(tx.QueryRow(ctx, demoQuery, id))
	if err != nil {
		return Demo{}, err
	}
	d, err := change(current)
	if err != nil {
		return Demo{}, err
	}
	if _, err := tx.Exec(ctx, `UPDATE demos SET category_id=$2,name=$3,slug=$4,description=$5,thumbnail_url=$6,type=$7,source_url=$8,sort_order=$9,is_active=$10,updated_at=GREATEST(clock_timestamp(),updated_at+INTERVAL '1 microsecond') WHERE id=$1`, id, d.CategoryID, d.Name, d.Slug, d.Description, d.ThumbnailURL, d.Type, d.SourceURL, d.SortOrder, d.IsActive); err != nil {
		return Demo{}, writeError(err)
	}
	if err := saveConfig(ctx, tx, id, d.Config); err != nil {
		return Demo{}, err
	}
	result, err := scanDemo(tx.QueryRow(ctx, demoQuery, id))
	if err != nil {
		return Demo{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Demo{}, writeError(err)
	}
	return result, nil
}
func (r *Repository) Delete(ctx context.Context, id int64) (*string, error) {
	var thumb *string
	err := r.pool.QueryRow(ctx, `DELETE FROM demos WHERE id=$1 RETURNING thumbnail_url`, id).Scan(&thumb)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, apperrors.NotFound
	}
	if err != nil {
		return nil, writeError(err)
	}
	return thumb, nil
}
func (r *Repository) List(ctx context.Context, filter ListFilter) ([]Demo, int64, error) {
	pattern := ""
	if filter.Query != "" {
		pattern = "%" + strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`).Replace(filter.Query) + "%"
	}
	const where = ` WHERE ($1::text='' OR d.name ILIKE $1 ESCAPE '\' OR d.slug ILIKE $1 ESCAPE '\' OR d.description ILIKE $1 ESCAPE '\') AND ($2::text='' OR d.type=$2) AND ($3::bigint IS NULL OR d.category_id=$3) AND ($4::boolean IS NULL OR d.is_active=$4)`
	var total int64
	if err := r.pool.QueryRow(ctx, `SELECT count(*) FROM demos d`+where, pattern, filter.Type, filter.CategoryID, filter.IsActive).Scan(&total); err != nil {
		return nil, 0, apperrors.Unavailable
	}
	rows, err := r.pool.Query(ctx, demoSelect+where+` ORDER BY d.sort_order,d.id LIMIT $5 OFFSET $6`, pattern, filter.Type, filter.CategoryID, filter.IsActive, filter.Page.Size, filter.Page.Offset())
	if err != nil {
		return nil, 0, apperrors.Unavailable
	}
	defer rows.Close()
	items := make([]Demo, 0)
	for rows.Next() {
		item, err := scanDemo(rows)
		if err != nil {
			return nil, 0, err
		}
		items = append(items, item)
	}
	if rows.Err() != nil {
		return nil, 0, apperrors.Unavailable
	}
	return items, total, nil
}
