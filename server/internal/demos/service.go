package demos

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"io"
	"log/slog"
	"showcase/internal/apperrors"
	"showcase/internal/networkpolicy"
	"showcase/internal/storage"
	"strings"
	"sync"
	"time"
)

type Service struct {
	repo         *Repository
	store        *storage.MinIO
	encoder      string
	uploads      chan struct{}
	policy       *networkpolicy.Policy
	checks       chan struct{}
	discovers    chan struct{}
	discoverMu   sync.Mutex
	lastDiscover time.Time
	mediaTools   MediaTools
}

func NewService(repo *Repository, store *storage.MinIO, encoder string) *Service {
	return &Service{repo: repo, store: store, encoder: encoder, uploads: make(chan struct{}, 2), policy: &networkpolicy.Policy{}, checks: make(chan struct{}, 2), discovers: make(chan struct{}, 1)}
}
func (s *Service) UploadThumbnail(ctx context.Context, id int64, data []byte) (Response, error) {
	select {
	case s.uploads <- struct{}{}:
		defer func() { <-s.uploads }()
	default:
		return Response{}, apperrors.Busy
	}
	ctx, cancel := context.WithTimeout(ctx, 60*time.Second)
	defer cancel()
	snapshot, err := s.repo.FindByID(ctx, id)
	if err != nil {
		return Response{}, err
	}
	image, err := NormalizeThumbnail(ctx, data, s.encoder)
	if err != nil {
		return Response{}, err
	}
	return s.saveThumbnail(ctx, snapshot, image)
}
func (s *Service) saveThumbnail(ctx context.Context, snapshot Demo, image []byte) (Response, error) {
	nonce := make([]byte, 16)
	if _, err := rand.Read(nonce); err != nil {
		return Response{}, apperrors.Unavailable
	}
	key := hex.EncodeToString(nonce) + ".webp"
	if err := s.store.Put(ctx, key, image); err != nil {
		return Response{}, err
	}
	demo, err := s.repo.UpdateThumbnail(ctx, snapshot, "/media/thumbnails/"+key)
	if err != nil {
		cleanCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
		if delErr := s.store.Delete(cleanCtx, key); delErr != nil {
			slog.Warn("failed to clean up unreferenced uploaded thumbnail", "key", key, "error", delErr.Error())
		}
		cancel()
		return Response{}, err
	}
	if snapshot.ThumbnailURL != nil && *snapshot.ThumbnailURL != "/media/thumbnails/"+key {
		s.cleanupThumbnail(ctx, snapshot.ThumbnailURL)
	}
	return toResponse(demo), nil
}
func (s *Service) cleanupThumbnail(ctx context.Context, oldURL *string) {
	if oldURL == nil || s.store == nil {
		return
	}
	const prefix = "/media/thumbnails/"
	if !strings.HasPrefix(*oldURL, prefix) {
		return
	}
	key := strings.TrimPrefix(*oldURL, prefix)
	if !storage.ValidKey(key) {
		return
	}
	cleanCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
	defer cancel()
	referenced, err := s.repo.ThumbnailReferenced(cleanCtx, *oldURL)
	if err != nil || referenced {
		return
	}
	if err := s.store.Delete(cleanCtx, key); err != nil {
		slog.Warn("failed to delete unreferenced thumbnail", "key", key, "error", err.Error())
	}
}
func (s *Service) ReadThumbnail(ctx context.Context, key string, admin bool) (io.ReadCloser, int64, error) {
	if !storage.ValidKey(key) {
		return nil, 0, apperrors.NotFound
	}
	allowed, err := s.repo.CanReadThumbnail(ctx, "/media/thumbnails/"+key, admin)
	if err != nil {
		return nil, 0, err
	}
	if !allowed {
		return nil, 0, apperrors.NotFound
	}
	return s.store.Get(ctx, key)
}
