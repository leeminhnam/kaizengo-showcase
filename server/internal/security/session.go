package security

import (
	"errors"
	"github.com/golang-jwt/jwt/v5"
	"showcase/internal/config"
	"strconv"
	"time"
)

type SessionClaims struct {
	jwt.RegisteredClaims
	UV string `json:"uv"`
}

func IssueSession(userID int64, updatedAt, now time.Time, secret []byte) (string, time.Time, error) {
	issued := now.UTC().Truncate(time.Second)
	expiry := issued.Add(config.SessionTTL)
	if len(secret) < 32 || userID < 1 || userID > 9007199254740991 || updatedAt.IsZero() {
		return "", time.Time{}, errors.New("invalid session input")
	}
	claims := SessionClaims{RegisteredClaims: jwt.RegisteredClaims{Issuer: "showcase", Audience: jwt.ClaimStrings{"showcase"}, Subject: strconv.FormatInt(userID, 10), IssuedAt: jwt.NewNumericDate(issued), ExpiresAt: jwt.NewNumericDate(expiry)}, UV: updatedAt.UTC().Format(time.RFC3339Nano)}
	token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(secret)
	return token, expiry, err
}
func ParseSession(token string, now time.Time, secret []byte) (SessionClaims, error) {
	var claims SessionClaims
	if len(token) > 4096 || len(secret) < 32 {
		return claims, errors.New("invalid session")
	}
	parsed, err := jwt.ParseWithClaims(token, &claims, func(t *jwt.Token) (any, error) { return secret, nil }, jwt.WithValidMethods([]string{"HS256"}), jwt.WithIssuer("showcase"), jwt.WithAudience("showcase"), jwt.WithExpirationRequired(), jwt.WithIssuedAt(), jwt.WithTimeFunc(func() time.Time { return now.UTC() }))
	if err != nil || !parsed.Valid {
		return claims, errors.New("invalid session")
	}
	id, idErr := strconv.ParseInt(claims.Subject, 10, 64)
	version, versionErr := time.Parse(time.RFC3339Nano, claims.UV)
	if idErr != nil || id < 1 || id > 9007199254740991 || strconv.FormatInt(id, 10) != claims.Subject || versionErr != nil || version.IsZero() || version.UTC().Format(time.RFC3339Nano) != claims.UV || claims.IssuedAt == nil || claims.ExpiresAt == nil || claims.ExpiresAt.Unix()-claims.IssuedAt.Unix() != 604800 {
		return claims, errors.New("invalid session claims")
	}
	return claims, nil
}
