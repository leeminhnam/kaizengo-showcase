package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"golang.org/x/term"
	"io"
	"log/slog"
	"net"
	"net/http"
	"os"
	"os/signal"
	"showcase/internal/auth"
	"showcase/internal/bootstrap"
	"showcase/internal/config"
	"showcase/internal/database"
	"showcase/internal/storage"
	"showcase/internal/users"
	"strings"
	"syscall"
	"time"
)

func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stderr, &slog.HandlerOptions{ReplaceAttr: func(_ []string, a slog.Attr) slog.Attr {
		if a.Key == slog.TimeKey {
			return slog.String(a.Key, a.Value.Time().UTC().Format(time.RFC3339Nano))
		}
		return a
	}})))
	if err := run(); err != nil {
		slog.Error("command failed", "error", err.Error())
		os.Exit(1)
	}
}
func run() error {
	command := "serve"
	if len(os.Args) > 1 {
		command = os.Args[1]
	}
	if command == "health" {
		port := os.Getenv("SERVER_PORT")
		if port == "" {
			port = "8080"
		}
		return bootstrap.CheckHealth(context.Background(), "http://"+net.JoinHostPort("127.0.0.1", port)+"/readyz")
	}
	if command != "serve" && command != "migrate" && command != "create-admin" && command != "init-storage" {
		return errors.New("use serve, migrate, create-admin, init-storage or health")
	}
	cfg, err := config.Load(os.Getenv)
	if err != nil {
		return err
	}
	ctx, cancel := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer cancel()
	if command == "init-storage" {
		client, err := storage.NewMinIO(cfg.MinIOEndpoint, cfg.MinIOAccessKey, cfg.MinIOSecretKey, cfg.MinIOBucket, cfg.MinIOSecure)
		if err != nil {
			return err
		}
		ctx, cancel := context.WithTimeout(ctx, 30*time.Second)
		defer cancel()
		if err := client.InitializeBucket(ctx); err != nil {
			return err
		}
		if appKey := os.Getenv("MINIO_APP_ACCESS_KEY"); appKey != "" {
			if err := storage.ProvisionAppUser(ctx, cfg.MinIOEndpoint, cfg.MinIOAccessKey, cfg.MinIOSecretKey, cfg.MinIOBucket, cfg.MinIOSecure, appKey, os.Getenv("MINIO_APP_SECRET_KEY")); err != nil {
				return err
			}
		}
		slog.Info("storage initialized", "bucket", cfg.MinIOBucket)
		return nil
	}
	if command == "migrate" || command == "create-admin" {
		pool, err := database.Open(ctx, cfg.DatabaseURL)
		if err != nil {
			return err
		}
		defer pool.Close()
		if command == "migrate" {
			return database.ApplyInitialSchema(ctx, pool)
		}
		flags := flag.NewFlagSet("create-admin", flag.ContinueOnError)
		username := flags.String("username", "", "initial admin username")
		if err := flags.Parse(os.Args[2:]); err != nil {
			return errors.New("invalid create-admin flags")
		}
		if *username == "" || flags.NArg() != 0 {
			return errors.New("create-admin requires --username")
		}
		password, err := readPassword()
		if err != nil {
			return err
		}
		service, err := auth.NewService(users.NewRepository(pool), cfg.JWTSecret, time.Now)
		if err != nil {
			return err
		}
		return service.CreateInitialAdmin(ctx, *username, string(password))
	}
	app, err := bootstrap.New(ctx, cfg)
	if err != nil {
		return err
	}
	defer app.Pool.Close()
	server := &http.Server{Addr: cfg.Addr, Handler: app.Handler, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 30 * time.Second, WriteTimeout: 90 * time.Second, IdleTimeout: 60 * time.Second, MaxHeaderBytes: 16 * 1024}
	failed := make(chan error, 1)
	go func() { failed <- server.ListenAndServe() }()
	slog.Info("server starting", "address", cfg.Addr)
	select {
	case err := <-failed:
		if err != nil && !errors.Is(err, http.ErrServerClosed) {
			return errors.New("HTTP server failed")
		}
	case <-ctx.Done():
		shutdown, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		if err := server.Shutdown(shutdown); err != nil {
			server.Close()
			return errors.New("HTTP shutdown timed out")
		}
	}
	return nil
}
func readPassword() ([]byte, error) {
	fd := int(os.Stdin.Fd())
	if term.IsTerminal(fd) {
		fmt.Fprint(os.Stderr, "Password: ")
		password, err := term.ReadPassword(fd)
		fmt.Fprintln(os.Stderr)
		if err != nil {
			return nil, errors.New("could not read password")
		}
		return password, nil
	}
	password, err := io.ReadAll(io.LimitReader(os.Stdin, 514))
	if err != nil || len(password) > 513 {
		return nil, errors.New("invalid password input")
	}
	// Strip only the line ending supplied by a pipe, never spaces in the password.
	value := strings.TrimSuffix(strings.TrimSuffix(string(password), "\n"), "\r")
	if strings.ContainsAny(value, "\r\n") {
		return nil, errors.New("password input must be one line")
	}
	return []byte(value), nil
}
