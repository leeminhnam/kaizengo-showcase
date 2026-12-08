package demos

import (
	"context"
	"errors"
	"net/http"
	"net/http/httputil"
	"net/url"
	"path"
	"showcase/internal/networkpolicy"
	"strings"
	"time"
)

// Path-based reverse proxy serves active static web demos under /demo/{slug}/.
func validProxySlug(slug string) bool {
	if len(slug) < 1 || len(slug) > 255 {
		return false
	}
	prevDash := false
	for i, c := range slug {
		if c >= 'a' && c <= 'z' || c >= '0' && c <= '9' {
			prevDash = false
			continue
		}
		if c == '-' && i > 0 && i < len(slug)-1 && !prevDash {
			prevDash = true
			continue
		}
		return false
	}
	return true
}

func parseProxyPath(rawPath string) (slug, subPath string, hasSlash, matched, valid bool) {
	if !strings.HasPrefix(rawPath, "/demo/") {
		return "", "", false, false, false
	}
	if strings.Contains(rawPath, "\\") {
		return "", "", false, true, false
	}
	after := strings.TrimPrefix(rawPath, "/demo/")
	if idx := strings.IndexByte(after, '/'); idx >= 0 {
		slug, subPath, hasSlash = after[:idx], after[idx:], true
	} else {
		slug = after
	}
	if !validProxySlug(slug) {
		return "", "", false, true, false
	}
	if hasSlash {
		clean := path.Clean(subPath)
		if strings.HasSuffix(subPath, "/") && clean != "/" {
			clean += "/"
		}
		if clean != subPath {
			return slug, "", true, true, false
		}
	}
	return slug, subPath, hasSlash, true, true
}

func sanitizeProxyResponse(res *http.Response, target *url.URL, prefix string) error {
	res.Header.Del("Set-Cookie")
	res.Header.Del("Server")
	res.Header.Del("X-Powered-By")
	res.Header.Del("Content-Location")
	res.Header.Del("Refresh")
	res.Header.Del("Alt-Svc")
	res.Header.Del("Link")
	res.Header.Del("Report-To")
	res.Header.Del("NEL")
	res.Header.Del("Access-Control-Allow-Origin")
	res.Header.Set("Cache-Control", "no-store")
	res.Header.Set("X-Content-Type-Options", "nosniff")
	res.Header.Set("Referrer-Policy", "no-referrer")
	res.Header.Set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
	// Block proxied static demos from calling same-origin /api/v1/admin/* endpoints.
	res.Header.Add("Content-Security-Policy", "connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'self'")
	if raw := res.Header.Get("Location"); raw != "" {
		location, err := url.Parse(raw)
		if err != nil {
			return errors.New("invalid upstream redirect")
		}
		location = target.ResolveReference(location)
		if !networkpolicy.SameOrigin(location, target) {
			return errors.New("upstream redirect outside demo origin")
		}
		base := strings.TrimSuffix(target.Path, "/")
		if base != "" && !strings.HasPrefix(location.Path, base+"/") && location.Path != base {
			return errors.New("redirect outside configured base")
		}
		rel := strings.TrimPrefix(location.Path, base)
		if strings.HasPrefix(rel, "//") || strings.Contains(rel, "\\") {
			return errors.New("unsafe redirect path")
		}
		if rel == "" {
			rel = "/"
		}
		location.Scheme = ""
		location.Host = ""
		location.Path = prefix + rel
		location.RawPath = ""
		res.Header.Set("Location", location.String())
	}
	for _, values := range res.Header {
		for _, value := range values {
			if strings.Contains(strings.ToLower(value), strings.ToLower(target.Hostname())) {
				return errors.New("upstream address in response headers")
			}
		}
	}
	return nil
}

func (s *Service) ProxyHandler(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		slug, subPath, hasSlash, matched, valid := parseProxyPath(r.URL.Path)
		if !matched {
			next.ServeHTTP(w, r)
			return
		}
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		if r.Method != "GET" && r.Method != "HEAD" {
			w.Header().Set("Allow", "GET, HEAD")
			http.Error(w, "Method not allowed", 405)
			return
		}
		if r.Header.Get("Upgrade") != "" || !valid {
			http.Error(w, "Unsupported request", 400)
			return
		}
		demo, err := s.repo.PublicBySlug(r.Context(), slug)
		if err != nil || demo.Type != "web" || demo.Config == nil {
			http.NotFound(w, r)
			return
		}
		prefix := "/demo/" + slug
		if !hasSlash {
			dest := prefix + "/"
			if r.URL.RawQuery != "" {
				dest += "?" + r.URL.RawQuery
			}
			http.Redirect(w, r, dest, http.StatusFound)
			return
		}
		if err := s.policy.Target(demo.Config.TargetURL); err != nil {
			http.Error(w, "Demo unavailable", 502)
			return
		}
		target, err := url.Parse(demo.Config.TargetURL)
		if err != nil {
			http.Error(w, "Demo unavailable", 502)
			return
		}
		ctx, cancel := context.WithTimeout(r.Context(), time.Duration(demo.Config.ProxyTimeout)*time.Second)
		defer cancel()
		proxy := httputil.ReverseProxy{Transport: s.policy.Transport("target"), Rewrite: func(pr *httputil.ProxyRequest) {
			pr.Out.URL.Scheme = target.Scheme
			pr.Out.URL.Host = target.Host
			pr.Out.URL.Path = strings.TrimSuffix(target.Path, "/") + subPath
			pr.Out.URL.RawPath = ""
			pr.Out.Host = target.Host
			pr.Out.Header = make(http.Header)
			for _, key := range []string{"Accept", "Accept-Language", "Range", "If-None-Match", "If-Modified-Since"} {
				if value := pr.In.Header.Get(key); value != "" {
					pr.Out.Header.Set(key, value)
				}
			}
			pr.Out.Header.Set("User-Agent", "ShowcaseViewer/1.0")
		}, ModifyResponse: func(res *http.Response) error { return sanitizeProxyResponse(res, target, prefix) }, ErrorHandler: func(w http.ResponseWriter, r *http.Request, err error) {
			status := 502
			if errors.Is(ctx.Err(), context.DeadlineExceeded) {
				status = 504
			}
			http.Error(w, "Demo unavailable", status)
		}}
		proxy.ServeHTTP(w, r.WithContext(ctx))
	})
}
