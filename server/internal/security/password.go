package security

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"errors"
	"golang.org/x/crypto/argon2"
	"showcase/internal/apperrors"
	"strings"
	"unicode/utf8"
)

const hashPrefix = "$argon2id$v=19$m=65536,t=3,p=1$"

// Admission only: no per-account/IP attempt counters or lockout window.
var passwordWork = make(chan struct{}, 2)

func admitPasswordWork() bool {
	select {
	case passwordWork <- struct{}{}:
		return true
	default:
		return false
	}
}

func ValidatePassword(password string) error {
	n := utf8.RuneCountInString(password)
	if !utf8.ValidString(password) || n < 8 || n > 128 {
		return errors.New("password must have 8-128 Unicode characters")
	}
	return nil
}
func HashPassword(password string) (string, error) {
	if err := ValidatePassword(password); err != nil {
		return "", err
	}
	if !admitPasswordWork() {
		return "", apperrors.Busy
	}
	defer func() { <-passwordWork }()
	salt := make([]byte, 16)
	if _, err := rand.Read(salt); err != nil {
		return "", err
	}
	key := argon2.IDKey([]byte(password), salt, 3, 64*1024, 1, 32)
	return hashPrefix + base64.RawStdEncoding.EncodeToString(salt) + "$" + base64.RawStdEncoding.EncodeToString(key), nil
}
func VerifyPassword(encodedHash, password string) (bool, error) {
	if len(encodedHash) > 255 || !strings.HasPrefix(encodedHash, hashPrefix) {
		return false, errors.New("unsupported password hash")
	}
	parts := strings.Split(strings.TrimPrefix(encodedHash, hashPrefix), "$")
	if len(parts) != 2 {
		return false, errors.New("malformed password hash")
	}
	salt, err := base64.RawStdEncoding.DecodeString(parts[0])
	if err != nil || len(salt) != 16 {
		return false, errors.New("invalid hash salt")
	}
	expected, err := base64.RawStdEncoding.DecodeString(parts[1])
	if err != nil || len(expected) != 32 {
		return false, errors.New("invalid hash key")
	}
	if !utf8.ValidString(password) || utf8.RuneCountInString(password) > 128 {
		return false, nil
	}
	if !admitPasswordWork() {
		return false, apperrors.Busy
	}
	defer func() { <-passwordWork }()
	key := argon2.IDKey([]byte(password), salt, 3, 64*1024, 1, 32)
	return subtle.ConstantTimeCompare(key, expected) == 1, nil
}
