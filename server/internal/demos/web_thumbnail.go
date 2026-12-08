package demos

import (
	"context"
	"github.com/chromedp/cdproto/fetch"
	"github.com/chromedp/cdproto/network"
	"github.com/chromedp/chromedp"
	"io"
	"net/http"
	"showcase/internal/apperrors"
	"sync/atomic"
)

// Chromium never gets an upstream socket: every HTTP(S) resource is fulfilled
// through the guarded Go client. The dead proxy and disabled non-proxied UDP
// prevent accidental direct egress. Workers/frames/sockets are also blocked.
func (s *Service) webThumbnail(ctx context.Context, raw string) ([]byte, error) {
	if err := s.policy.Target(raw); err != nil {
		return nil, err
	}
	options := append([]chromedp.ExecAllocatorOption{}, chromedp.DefaultExecAllocatorOptions[:]...)
	options = append(options, chromedp.ExecPath(s.mediaTools.Chromium), chromedp.WindowSize(960, 540), chromedp.ProxyServer("http://127.0.0.1:9"), chromedp.Flag("proxy-bypass-list", "<-loopback>"), chromedp.Flag("disable-quic", true), chromedp.Flag("force-webrtc-ip-handling-policy", "disable_non_proxied_udp"), chromedp.Flag("disable-dev-shm-usage", true), chromedp.Flag("no-sandbox", false), chromedp.Flag("dns-prefetch-disable", true), chromedp.Flag("host-resolver-rules", "MAP * ~NOTFOUND"))
	allocator, stop := chromedp.NewExecAllocator(ctx, options...)
	defer stop()
	browser, closeBrowser := chromedp.NewContext(allocator)
	defer closeBrowser()
	if err := chromedp.Do(browser); err != nil {
		return nil, apperrors.Unavailable
	}
	browser, cancelWork := context.WithCancel(browser)
	defer cancelWork()
	var requests atomic.Int64
	var total atomic.Int64
	slots := make(chan struct{}, 6)
	client := s.policy.Client("target")
	if err := chromedp.Listen(browser, func(event any) {
		paused, ok := event.(*fetch.EventRequestPaused)
		if !ok {
			return
		}
		select {
		case slots <- struct{}{}:
		default:
			cancelWork()
			return
		}
		go func() {
			defer func() { <-slots }()
			fail := func() {
				_, _ = chromedp.Call(browser, fetch.FailRequest, fetch.FailRequestParams{RequestID: paused.RequestID, ErrorReason: network.ErrorReasonBlockedByClient})
			}
			if requests.Add(1) > 64 || paused.Request.Method != "GET" || !mediaURLAllowed(raw, paused.Request.URL) {
				fail()
				return
			}
			req, err := http.NewRequestWithContext(browser, "GET", paused.Request.URL, nil)
			if err != nil {
				fail()
				return
			}
			res, err := client.Do(req)
			if err != nil {
				fail()
				return
			}
			body, err := io.ReadAll(io.LimitReader(res.Body, 8*1024*1024+1))
			res.Body.Close()
			if err != nil || len(body) > 8*1024*1024 || total.Add(int64(len(body))) > 32*1024*1024 || res.StatusCode < 200 || res.StatusCode >= 300 {
				fail()
				return
			}
			headers := []*fetch.HeaderEntry{{Name: "Content-Type", Value: res.Header.Get("Content-Type")}, {Name: "Content-Security-Policy", Value: "connect-src 'none'; worker-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'self'"}, {Name: "Cache-Control", Value: "no-store"}}
			// Preserve source CSP as an additional policy, never weaken it.
			if csp := res.Header.Get("Content-Security-Policy"); csp != "" {
				headers = append(headers, &fetch.HeaderEntry{Name: "Content-Security-Policy", Value: csp})
			}
			_, _ = chromedp.Call(browser, fetch.FulfillRequest, fetch.FulfillRequestParams{RequestID: paused.RequestID, ResponseCode: int64(res.StatusCode), ResponseHeaders: headers, Body: body})
		}()
	}); err != nil {
		return nil, apperrors.Unavailable
	}
	if _, err := chromedp.Call(browser, fetch.Enable, fetch.EnableParams{}); err != nil {
		return nil, apperrors.Unavailable
	}
	if err := chromedp.Do(browser, chromedp.EmulateViewport(960, 540), chromedp.Navigate(raw), chromedp.WaitReady("body")); err != nil {
		return nil, apperrors.MediaSourceFailed
	}
	image, err := chromedp.Run(browser, chromedp.CaptureScreenshot())
	if err != nil {
		return nil, apperrors.MediaSourceFailed
	}
	return image, nil
}
