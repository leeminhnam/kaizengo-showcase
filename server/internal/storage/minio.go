package storage

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"github.com/minio/madmin-go/v4"
	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
	"io"
	"net"
	"net/http"
	"regexp"
	"showcase/internal/apperrors"
	"strings"
	"time"
)

type MinIO struct {
	client *minio.Client
	bucket string
}

var keyPattern = regexp.MustCompile(`^[a-f0-9]{32}\.webp$`)

func ValidKey(key string) bool { return keyPattern.MatchString(key) }
func NewMinIO(endpoint, key, secret, bucket string, secure bool) (*MinIO, error) {
	transport := &http.Transport{Proxy: nil, DialContext: (&net.Dialer{Timeout: 5 * time.Second, KeepAlive: 30 * time.Second}).DialContext, TLSHandshakeTimeout: 5 * time.Second, ResponseHeaderTimeout: 10 * time.Second, MaxIdleConns: 20, MaxIdleConnsPerHost: 10, IdleConnTimeout: time.Minute}
	client, err := minio.New(endpoint, &minio.Options{Creds: credentials.NewStaticV4(key, secret, ""), Secure: secure, Transport: transport, MaxRetries: 1, Region: "us-east-1", BucketLookup: minio.BucketLookupPath})
	if err != nil {
		return nil, errors.New("invalid MinIO configuration")
	}
	return &MinIO{client: client, bucket: bucket}, nil
}
func (s *MinIO) Check(ctx context.Context) error {
	exists, err := s.client.BucketExists(ctx, s.bucket)
	if err != nil || !exists {
		return apperrors.Unavailable
	}
	return nil
}

// InitializeBucket is an explicit operator command, never an automatic request side effect.
func (s *MinIO) InitializeBucket(ctx context.Context) error {
	var lastErr error
	for attempt := 0; attempt < 15; attempt++ {
		exists, err := s.client.BucketExists(ctx, s.bucket)
		if err == nil {
			if exists {
				return nil
			}
			if err := s.client.MakeBucket(ctx, s.bucket, minio.MakeBucketOptions{Region: "us-east-1"}); err != nil {
				return apperrors.Unavailable
			}
			return nil
		}
		lastErr = err
		select {
		case <-ctx.Done():
			return apperrors.Unavailable
		case <-time.After(time.Second):
		}
	}
	_ = lastErr
	return apperrors.Unavailable
}

// ProvisionAppUser creates or updates the limited MinIO application user and attaches
// its bucket-scoped thumbnail policy using operator root credentials.
func ProvisionAppUser(ctx context.Context, endpoint, rootUser, rootPassword, bucket string, secure bool, appKey, appSecret string) error {
	if appKey == "" || appSecret == "" {
		return errors.New("MINIO_APP_ACCESS_KEY and MINIO_APP_SECRET_KEY are required")
	}
	if appKey == rootUser {
		return errors.New("MINIO_ACCESS_KEY must be separate from MINIO_ROOT_USER")
	}
	if bucket == "" || strings.ContainsAny(bucket, "/*?\"\\") {
		return errors.New("invalid MINIO_BUCKET")
	}
	transport := &http.Transport{Proxy: nil, DialContext: (&net.Dialer{Timeout: 5 * time.Second, KeepAlive: 30 * time.Second}).DialContext, TLSHandshakeTimeout: 5 * time.Second, ResponseHeaderTimeout: 10 * time.Second}
	adm, err := madmin.NewWithOptions(endpoint, &madmin.Options{
		Creds:     credentials.NewStaticV4(rootUser, rootPassword, ""),
		Secure:    secure,
		Transport: transport,
	})
	if err != nil {
		return errors.New("invalid MinIO admin configuration")
	}
	policyDoc := map[string]any{
		"Version": "2012-10-17",
		"Statement": []map[string]any{
			{
				"Effect":   "Allow",
				"Action":   []string{"s3:GetBucketLocation", "s3:ListBucket"},
				"Resource": []string{"arn:aws:s3:::" + bucket},
			},
			{
				"Effect":   "Allow",
				"Action":   []string{"s3:GetObject", "s3:PutObject", "s3:DeleteObject"},
				"Resource": []string{"arn:aws:s3:::" + bucket + "/thumbnails/*"},
			},
		},
	}
	policyBytes, err := json.Marshal(policyDoc)
	if err != nil {
		return err
	}
	const policyName = "showcase-thumbnails"
	if err := adm.AddUser(ctx, appKey, appSecret); err != nil {
		return err
	}
	if err := adm.AddCannedPolicy(ctx, policyName, policyBytes); err != nil {
		return err
	}
	if _, err := adm.AttachPolicy(ctx, madmin.PolicyAssociationReq{
		Policies: []string{policyName},
		User:     appKey,
	}); err != nil {
		// MinIO returns an error if the exact policy is already attached to this user.
		if !strings.Contains(strings.ToLower(err.Error()), "already") {
			return err
		}
	}
	return nil
}
func (s *MinIO) Put(ctx context.Context, key string, data []byte) error {
	if !ValidKey(key) {
		return apperrors.InvalidImage
	}
	_, err := s.client.PutObject(ctx, s.bucket, "thumbnails/"+key, bytes.NewReader(data), int64(len(data)), minio.PutObjectOptions{ContentType: "image/webp", DisableMultipart: true})
	if err != nil {
		return apperrors.Unavailable
	}
	return nil
}
func (s *MinIO) Get(ctx context.Context, key string) (io.ReadCloser, int64, error) {
	if !ValidKey(key) {
		return nil, 0, apperrors.NotFound
	}
	object, err := s.client.GetObject(ctx, s.bucket, "thumbnails/"+key, minio.GetObjectOptions{})
	if err != nil {
		return nil, 0, apperrors.Unavailable
	}
	info, err := object.Stat()
	if err != nil {
		object.Close()
		if minio.ToErrorResponse(err).Code == "NoSuchKey" {
			return nil, 0, apperrors.NotFound
		}
		return nil, 0, apperrors.Unavailable
	}
	if info.Size > 5*1024*1024 {
		object.Close()
		return nil, 0, apperrors.Unavailable
	}
	return object, info.Size, nil
}
func (s *MinIO) Delete(ctx context.Context, key string) error {
	if !ValidKey(key) {
		return nil
	}
	if err := s.client.RemoveObject(ctx, s.bucket, "thumbnails/"+key, minio.RemoveObjectOptions{}); err != nil {
		if minio.ToErrorResponse(err).Code == "NoSuchKey" {
			return nil
		}
		return apperrors.Unavailable
	}
	return nil
}
