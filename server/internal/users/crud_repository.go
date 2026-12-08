package users

import (
	"context"
	"errors"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"showcase/internal/apperrors"
	"showcase/internal/validation"
)

func writeError(err error) error {
	var pg *pgconn.PgError
	if errors.As(err, &pg) && pg.Code == "23505" {
		return apperrors.UsernameExists
	}
	return apperrors.Unavailable
}
func (r *Repository) beginMutation(ctx context.Context) (pgx.Tx, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return nil, apperrors.Unavailable
	} // ponytail: serialize rare account mutations; revisit per-account locking if write throughput grows.
	if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock(910002)`); err != nil {
		tx.Rollback(context.Background())
		return nil, apperrors.Unavailable
	}
	return tx, nil
}
func (r *Repository) Create(ctx context.Context, u User) (User, error) {
	tx, err := r.beginMutation(ctx)
	if err != nil {
		return User{}, err
	}
	defer tx.Rollback(context.Background())
	item, err := scan(tx.QueryRow(ctx, `INSERT INTO users(username,password_hash,is_active) VALUES($1,$2,$3) RETURNING `+columns, u.Username, u.PasswordHash, u.IsActive))
	if err != nil {
		return User{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return User{}, writeError(err)
	}
	return item, nil
}
func activeGuard(ctx context.Context, tx pgx.Tx) error {
	var count int
	if err := tx.QueryRow(ctx, `SELECT count(*) FROM users WHERE is_active`).Scan(&count); err != nil {
		return apperrors.Unavailable
	}
	if count <= 1 {
		return apperrors.LastActiveAdmin
	}
	return nil
}
func (r *Repository) Mutate(ctx context.Context, id, actor int64, change func(User) (User, error)) (User, error) {
	tx, err := r.beginMutation(ctx)
	if err != nil {
		return User{}, err
	}
	defer tx.Rollback(context.Background())
	current, err := scan(tx.QueryRow(ctx, `SELECT `+columns+` FROM users WHERE id=$1 FOR UPDATE`, id))
	if err != nil {
		return User{}, err
	}
	item, err := change(current)
	if err != nil {
		return User{}, err
	}
	if !item.IsActive && id == actor {
		return User{}, apperrors.SelfAccountProtected
	}
	if current.IsActive && !item.IsActive {
		if err := activeGuard(ctx, tx); err != nil {
			return User{}, err
		}
	}
	if item.Username != current.Username || item.IsActive != current.IsActive || item.PasswordHash != current.PasswordHash {
		item, err = scan(tx.QueryRow(ctx, `UPDATE users SET username=$2,password_hash=$3,is_active=$4,updated_at=GREATEST(clock_timestamp(),updated_at+INTERVAL '1 microsecond') WHERE id=$1 RETURNING `+columns, id, item.Username, item.PasswordHash, item.IsActive))
		if err != nil {
			return User{}, err
		}
	}
	if err := tx.Commit(ctx); err != nil {
		return User{}, writeError(err)
	}
	return item, nil
}
func (r *Repository) Delete(ctx context.Context, id, actor int64) error {
	tx, err := r.beginMutation(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(context.Background())
	current, err := scan(tx.QueryRow(ctx, `SELECT `+columns+` FROM users WHERE id=$1 FOR UPDATE`, id))
	if err != nil {
		return err
	}
	if id == actor {
		return apperrors.SelfAccountProtected
	}
	if current.IsActive {
		if err := activeGuard(ctx, tx); err != nil {
			return err
		}
	}
	if _, err := tx.Exec(ctx, `DELETE FROM users WHERE id=$1`, id); err != nil {
		return writeError(err)
	}
	if err := tx.Commit(ctx); err != nil {
		return writeError(err)
	}
	return nil
}
func (r *Repository) List(ctx context.Context, page validation.Page) ([]User, int64, error) {
	var total int64
	if err := r.pool.QueryRow(ctx, `SELECT count(*) FROM users`).Scan(&total); err != nil {
		return nil, 0, apperrors.Unavailable
	}
	rows, err := r.pool.Query(ctx, `SELECT id,username,''::text,is_active,last_login_at,created_at,updated_at FROM users ORDER BY id LIMIT $1 OFFSET $2`, page.Size, page.Offset())
	if err != nil {
		return nil, 0, apperrors.Unavailable
	}
	defer rows.Close()
	items := make([]User, 0)
	for rows.Next() {
		item, err := scan(rows)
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
