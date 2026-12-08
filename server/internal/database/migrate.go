package database

import (
	"context"
	_ "embed"
	"errors"
	"github.com/jackc/pgx/v5/pgxpool"
)

//go:embed migrations/001_initial.sql
var initialSchema string

// ApplyInitialSchema only initializes an empty application schema, never upgrades or resets it.
func ApplyInitialSchema(ctx context.Context, pool *pgxpool.Pool) error {
	tx, err := pool.Begin(ctx)
	if err != nil {
		return errors.New("could not begin migration")
	}
	defer tx.Rollback(context.Background())
	if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock(910001)`); err != nil {
		return errors.New("could not lock migration")
	}
	var existing bool
	if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema=current_schema() AND table_name IN ('categories','demos','demo_configs','users'))`).Scan(&existing); err != nil {
		return errors.New("could not inspect database schema")
	}
	if existing {
		return errors.New("application tables already exist; initial migration refused")
	}
	if _, err := tx.Exec(ctx, initialSchema); err != nil {
		return errors.New("initial migration failed; transaction rolled back")
	}
	if err := tx.Commit(ctx); err != nil {
		return errors.New("migration commit failed")
	}
	return nil
}
