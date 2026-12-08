package users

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

const columns = `id,username,password_hash,is_active,last_login_at,created_at,updated_at`

func scan(row pgx.Row) (User, error) {
	var user User
	err := row.Scan(&user.ID, &user.Username, &user.PasswordHash, &user.IsActive, &user.LastLoginAt, &user.CreatedAt, &user.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return user, apperrors.NotFound
	}
	if err != nil {
		return user, writeError(err)
	}
	user.CreatedAt = user.CreatedAt.UTC()
	user.UpdatedAt = user.UpdatedAt.UTC()
	if user.LastLoginAt != nil {
		utc := user.LastLoginAt.UTC()
		user.LastLoginAt = &utc
	}
	return user, nil
}
func (r *Repository) FindByUsername(ctx context.Context, username string) (User, error) {
	return scan(r.pool.QueryRow(ctx, `SELECT `+columns+` FROM users WHERE username=$1`, username))
}
func (r *Repository) FindByID(ctx context.Context, id int64) (User, error) {
	return scan(r.pool.QueryRow(ctx, `SELECT `+columns+` FROM users WHERE id=$1`, id))
}
func (r *Repository) CompleteLogin(ctx context.Context, snapshot User, now time.Time) (User, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return User{}, apperrors.Unavailable
	}
	defer tx.Rollback(context.Background())
	current, err := scan(tx.QueryRow(ctx, `SELECT `+columns+` FROM users WHERE id=$1 FOR UPDATE`, snapshot.ID))
	if errors.Is(err, apperrors.NotFound) {
		return User{}, apperrors.ResourceChanged
	}
	if err != nil {
		return User{}, err
	}
	if !current.IsActive || current.PasswordHash != snapshot.PasswordHash || !current.UpdatedAt.Equal(snapshot.UpdatedAt) {
		return User{}, apperrors.ResourceChanged
	}
	user, err := scan(tx.QueryRow(ctx, `UPDATE users SET last_login_at=$2 WHERE id=$1 RETURNING `+columns, current.ID, now.UTC()))
	if err != nil {
		return User{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return User{}, apperrors.Unavailable
	}
	return user, nil
}
func (r *Repository) RevokeSessions(ctx context.Context, id int64, version time.Time) error {
	_, err := r.pool.Exec(ctx, `UPDATE users SET updated_at=GREATEST(clock_timestamp(),updated_at + INTERVAL '1 microsecond') WHERE id=$1 AND is_active=true AND updated_at=$2`, id, version.UTC())
	if err != nil {
		return apperrors.Unavailable
	}
	return nil
}
func (r *Repository) CreateInitialAdmin(ctx context.Context, username, hash string, now time.Time) error {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return apperrors.Unavailable
	}
	defer tx.Rollback(context.Background())
	if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock(910002)`); err != nil {
		return apperrors.Unavailable
	}
	var exists bool
	if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM users)`).Scan(&exists); err != nil {
		return apperrors.Unavailable
	}
	if exists {
		return apperrors.BootstrapClosed
	}
	if _, err := tx.Exec(ctx, `INSERT INTO users(username,password_hash,created_at,updated_at) VALUES($1,$2,$3,$3)`, username, hash, now.UTC()); err != nil {
		return apperrors.Unavailable
	}
	if err := tx.Commit(ctx); err != nil {
		return apperrors.Unavailable
	}
	return nil
}
