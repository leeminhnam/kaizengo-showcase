package config

import (
	"errors"
	"fmt"
	"net"
	"net/url"
	"showcase/internal/networkpolicy"
	"strconv"
	"strings"
	"time"
)

const SessionTTL = 168 * time.Hour

type Config struct {
	Addr            string
	Environment     string
	DatabaseURL     string
	JWTSecret       []byte
	AllowedOrigins  []string
	TrustedProxies  []string
	MinIOEndpoint   string
	MinIOAccessKey  string
	MinIOSecretKey  string
	MinIOBucket     string
	MinIOSecure     bool
	CWebPPath      string
	DemoPolicy     *networkpolicy.Policy
}

func Load(getenv func(string) string) (Config, error) {
	value := func(key, fallback string) string {
		if v := getenv(key); v != "" {
			return v
		}
		return fallback
	}
	cfg := Config{Environment: value("APP_ENV", "development"), JWTSecret: []byte(getenv("JWT_SECRET")), MinIOEndpoint: getenv("MINIO_ENDPOINT"), MinIOAccessKey: getenv("MINIO_ACCESS_KEY"), MinIOSecretKey: getenv("MINIO_SECRET_KEY"), MinIOBucket: getenv("MINIO_BUCKET"), CWebPPath: value("CWEBP_PATH", "cwebp")}
	if cfg.Environment != "development" && cfg.Environment != "production" && cfg.Environment != "test" {
		return cfg, errors.New("invalid APP_ENV")
	}
	if len(cfg.JWTSecret) < 32 || strings.Contains(strings.ToLower(string(cfg.JWTSecret)), "replace_") {
		return cfg, errors.New("JWT_SECRET must contain at least 32 bytes and not be a placeholder")
	}
	if ttl := value("JWT_EXPIRES_IN", "168h"); ttl != "168h" {
		return cfg, errors.New("JWT_EXPIRES_IN must be 168h")
	}
	port := value("SERVER_PORT", "8080")
	if !validPort(port) {
		return cfg, errors.New("invalid SERVER_PORT")
	}
	cfg.Addr = net.JoinHostPort(value("SERVER_HOST", "127.0.0.1"), port)
	for _, key := range []string{"DB_HOST", "DB_USER", "DB_PASSWORD", "DB_NAME"} {
		if getenv(key) == "" {
			return cfg, fmt.Errorf("%s is required", key)
		}
	}
	dbPort := value("DB_PORT", "5432")
	if !validPort(dbPort) {
		return cfg, errors.New("invalid DB_PORT")
	}
	dbURL := url.URL{Scheme: "postgres", Host: net.JoinHostPort(getenv("DB_HOST"), dbPort), User: url.UserPassword(getenv("DB_USER"), getenv("DB_PASSWORD")), Path: "/" + getenv("DB_NAME")}
	query := url.Values{"sslmode": {value("DB_SSLMODE", "disable")}, "connect_timeout": {"5"}}
	dbURL.RawQuery = query.Encode()
	cfg.DatabaseURL = dbURL.String()
	origins := value("ALLOWED_ORIGINS", getenv("CORS_ALLOWED_ORIGINS"))
	if origins == "" {
		return cfg, errors.New("ALLOWED_ORIGINS is required")
	}
	for _, raw := range strings.Split(origins, ",") {
		origin := strings.TrimSpace(raw)
		u, err := url.Parse(origin)
		if err != nil || u.Host == "" || u.User != nil || u.Path != "" || u.RawQuery != "" || u.Fragment != "" || strings.Contains(origin, "*") || (u.Scheme != "http" && u.Scheme != "https") || u.String() != origin {
			return cfg, errors.New("ALLOWED_ORIGINS must contain exact HTTP(S) origins")
		}
		if cfg.Environment == "production" && u.Scheme != "https" {
			return cfg, errors.New("production origins must use HTTPS")
		}
		cfg.AllowedOrigins = append(cfg.AllowedOrigins, origin)
	}
	if proxies := getenv("TRUSTED_PROXIES"); proxies != "" {
		for _, raw := range strings.Split(proxies, ",") {
			proxy := strings.TrimSpace(raw)
			if net.ParseIP(proxy) == nil {
				if _, _, err := net.ParseCIDR(proxy); err != nil {
					return cfg, errors.New("invalid TRUSTED_PROXIES")
				}
			}
			cfg.TrustedProxies = append(cfg.TrustedProxies, proxy)
		}
	}
	host, port, err := net.SplitHostPort(cfg.MinIOEndpoint)
	if err != nil || host == "" || !validPort(port) || strings.ContainsAny(host, "/?#@") {
		return cfg, errors.New("MINIO_ENDPOINT must be host:port, without scheme/path")
	}
	if cfg.MinIOAccessKey == "" || cfg.MinIOSecretKey == "" || cfg.MinIOBucket == "" {
		return cfg, errors.New("MinIO credentials and bucket are required")
	}
	cfg.MinIOSecure, err = strconv.ParseBool(value("MINIO_SECURE", "false"))
	if err != nil {
		return cfg, errors.New("invalid MINIO_SECURE")
	}
	cfg.DemoPolicy, err = networkpolicy.New(csv(getenv("DEMO_ALLOWED_CIDRS")), csv(getenv("DEMO_ALLOWED_HOSTS")), csv(getenv("DEMO_ALLOWED_PORTS")), csv(getenv("CDN_ALLOWED_ORIGINS")), csv(getenv("MEDIA_ALLOWED_ORIGINS")))
	if err != nil {
		return cfg, err
	}
	cfg.DemoPolicy.BlockHosts(getenv("DB_HOST"), host)
	return cfg, nil
}
func csv(raw string) []string {
	if raw == "" {
		return nil
	}
	values := strings.Split(raw, ",")
	for i := range values {
		values[i] = strings.TrimSpace(values[i])
	}
	return values
}
func validPort(port string) bool {
	n, err := strconv.Atoi(port)
	return err == nil && n > 0 && n <= 65535
}
