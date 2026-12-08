package categories

import (
	"context"
	"errors"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
	"showcase/internal/apperrors"
	"showcase/internal/validation"
)

type Repository struct{ pool *pgxpool.Pool }

func NewRepository(pool *pgxpool.Pool) *Repository { return &Repository{pool: pool} }

const columns = `id,name,slug,parent_id,sort_order,is_active,created_at,updated_at`

func scan(row pgx.Row) (Category, error) {
	var item Category
	err := row.Scan(&item.ID, &item.Name, &item.Slug, &item.ParentID, &item.SortOrder, &item.IsActive, &item.CreatedAt, &item.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return item, apperrors.NotFound
	}
	if err != nil {
		return item, repoError(err)
	}
	return item, nil
}
func repoError(err error) error {
	var pg *pgconn.PgError
	if errors.As(err, &pg) {
		if pg.Code == "23505" {
			return apperrors.SlugExists
		}
		if pg.Code == "23503" {
			return apperrors.CategoryNotEmpty
		}
	}
	return apperrors.Unavailable
}
func (r *Repository) FindByID(ctx context.Context, id int64) (Category, error) {
	return scan(r.pool.QueryRow(ctx, `SELECT `+columns+` FROM categories WHERE id=$1`, id))
}
func (r *Repository) List(ctx context.Context) ([]Category, error) {
	rows, err := r.pool.Query(ctx, `SELECT c.id,c.name,c.slug,c.parent_id,c.sort_order,c.is_active,c.created_at,c.updated_at FROM categories c LEFT JOIN categories p ON p.id=c.parent_id ORDER BY COALESCE(p.sort_order,c.sort_order),COALESCE(c.parent_id,c.id),(c.parent_id IS NOT NULL),c.sort_order,c.id`)
	if err != nil {
		return nil, apperrors.Unavailable
	}
	defer rows.Close()
	items := make([]Category, 0)
	for rows.Next() {
		item, err := scan(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	if rows.Err() != nil {
		return nil, apperrors.Unavailable
	}
	return items, nil
}

// ponytail: serialize category writes with one transaction lock; use narrower locks if write throughput requires it.
func lock(ctx context.Context, tx pgx.Tx) error {
	if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock(910003)`); err != nil {
		return apperrors.Unavailable
	}
	return nil
}
func checkParent(ctx context.Context, tx pgx.Tx, item Category) error {
	if item.ParentID == nil {
		return nil
	}
	if *item.ParentID == item.ID {
		return validation.Error("parent_id", "SELF_PARENT", "Danh mục không thể tự làm cha.")
	}
	var parent *int64
	err := tx.QueryRow(ctx, `SELECT parent_id FROM categories WHERE id=$1`, *item.ParentID).Scan(&parent)
	if errors.Is(err, pgx.ErrNoRows) {
		return validation.Error("parent_id", "NOT_FOUND", "Danh mục cha không tồn tại.")
	}
	if err != nil {
		return apperrors.Unavailable
	}
	if parent != nil {
		return validation.Error("parent_id", "MAX_DEPTH", "Danh mục cha phải ở cấp một.")
	}
	var children bool
	if item.ID != 0 {
		if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM categories WHERE parent_id=$1)`, item.ID).Scan(&children); err != nil {
			return apperrors.Unavailable
		}
	}
	if children {
		return apperrors.CategoryDepthConflict
	}
	return nil
}
func (r *Repository) Create(ctx context.Context, item Category) (Category, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return Category{}, apperrors.Unavailable
	}
	defer tx.Rollback(context.Background())
	if err := lock(ctx, tx); err != nil {
		return Category{}, err
	}
	if err := checkParent(ctx, tx, item); err != nil {
		return Category{}, err
	}
	result, err := scan(tx.QueryRow(ctx, `INSERT INTO categories(name,slug,parent_id,sort_order,is_active) VALUES($1,$2,$3,$4,$5) RETURNING `+columns, item.Name, item.Slug, item.ParentID, item.SortOrder, item.IsActive))
	if err != nil {
		return Category{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Category{}, repoError(err)
	}
	return result, nil
}
func (r *Repository) Mutate(ctx context.Context, id int64, change func(Category) (Category, error)) (Category, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return Category{}, apperrors.Unavailable
	}
	defer tx.Rollback(context.Background())
	if err := lock(ctx, tx); err != nil {
		return Category{}, err
	}
	current, err := scan(tx.QueryRow(ctx, `SELECT `+columns+` FROM categories WHERE id=$1 FOR UPDATE`, id))
	if err != nil {
		return Category{}, err
	}
	item, err := change(current)
	if err != nil {
		return Category{}, err
	}
	if err := checkParent(ctx, tx, item); err != nil {
		return Category{}, err
	}
	result, err := scan(tx.QueryRow(ctx, `UPDATE categories SET name=$2,slug=$3,parent_id=$4,sort_order=$5,is_active=$6,updated_at=GREATEST(clock_timestamp(),updated_at+INTERVAL '1 microsecond') WHERE id=$1 RETURNING `+columns, id, item.Name, item.Slug, item.ParentID, item.SortOrder, item.IsActive))
	if err != nil {
		return Category{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Category{}, repoError(err)
	}
	return result, nil
}
func (r *Repository) Delete(ctx context.Context, id int64) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return apperrors.Unavailable
	}
	defer tx.Rollback(context.Background())
	if err := lock(ctx, tx); err != nil {
		return err
	}
	if _, err := scan(tx.QueryRow(ctx, `SELECT `+columns+` FROM categories WHERE id=$1 FOR UPDATE`, id)); err != nil {
		return err
	}
	var used bool
	if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM categories WHERE parent_id=$1) OR EXISTS(SELECT 1 FROM demos WHERE category_id=$1)`, id).Scan(&used); err != nil {
		return apperrors.Unavailable
	}
	if used {
		return apperrors.CategoryNotEmpty
	}
	if _, err := tx.Exec(ctx, `DELETE FROM categories WHERE id=$1`, id); err != nil {
		return repoError(err)
	}
	if err := tx.Commit(ctx); err != nil {
		return repoError(err)
	}
	return nil
}
