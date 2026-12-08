package networkpolicy

import (
	"errors"
	"net"
	"net/netip"
	"net/url"
	"path"
	"showcase/internal/apperrors"
	"showcase/internal/storage"
	"showcase/internal/validation"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"
)

// Ports blocked in open-LAN mode (when DEMO_ALLOWED_PORTS is empty):
// databases, caches, remote admin, container/storage infra, and industrial PLC/SCADA protocols.
var blockedInfraPorts = map[uint16]bool{
	22: true, 23: true, 53: true, 102: true, 135: true, 139: true, 445: true,
	502: true, 1433: true, 1883: true, 2375: true, 2376: true, 3306: true, 3389: true,
	4840: true, 5432: true, 5672: true, 5900: true, 6379: true, 6443: true, 8883: true,
	9000: true, 9001: true, 9090: true, 9200: true, 9443: true, 20000: true,
	27017: true, 44818: true, 47808: true,
}

var defaultBlockedHosts = []string{"localhost", "postgres", "minio", "api", "frontend", "cloudflared"}

type Policy struct {
	cidrs        []netip.Prefix
	hosts        map[string]bool
	ports        map[uint16]bool
	cdn          map[string]bool
	media        map[string]bool
	blockedHosts map[string]bool

	blockMu      sync.Mutex
	blockedIPs   map[netip.Addr]bool
	blockedUntil time.Time
}

func New(cidrs, hosts, ports, cdn, media []string) (*Policy, error) {
	p := &Policy{hosts: map[string]bool{}, ports: map[uint16]bool{}, cdn: map[string]bool{}, media: map[string]bool{}, blockedHosts: map[string]bool{}}
	for _, h := range defaultBlockedHosts {
		p.blockedHosts[h] = true
	}
	for _, value := range cidrs {
		prefix, err := netip.ParsePrefix(value)
		if err != nil {
			return nil, errors.New("invalid DEMO_ALLOWED_CIDRS")
		}
		p.cidrs = append(p.cidrs, prefix.Masked())
	}
	for _, value := range hosts {
		u, err := url.Parse("http://" + value)
		if err != nil || u.Hostname() != value || u.Port() != "" || u.User != nil || u.Path != "" || strings.ContainsAny(value, "*?#\\") {
			return nil, errors.New("invalid DEMO_ALLOWED_HOSTS")
		}
		p.hosts[strings.ToLower(value)] = true
	}
	for _, value := range ports {
		port, err := strconv.ParseUint(value, 10, 16)
		if err != nil || port == 0 {
			return nil, errors.New("invalid DEMO_ALLOWED_PORTS")
		}
		p.ports[uint16(port)] = true
	}
	for _, set := range []struct {
		values []string
		dst    map[string]bool
	}{{cdn, p.cdn}, {media, p.media}} {
		for _, value := range set.values {
			u, err := url.Parse(value)
			if err != nil || u.Scheme != "https" || u.Host == "" || u.User != nil || u.Path != "" || u.RawQuery != "" || u.Fragment != "" || strings.Contains(value, "*") {
				return nil, errors.New("CDN/media origins must be exact HTTPS origins")
			}
			set.dst[u.Scheme+"://"+strings.ToLower(u.Host)] = true
		}
	}
	return p, nil
}
func (p *Policy) BlockHosts(names ...string) {
	if p.blockedHosts == nil {
		p.blockedHosts = map[string]bool{}
	}
	for _, name := range names {
		h := strings.ToLower(strings.TrimSpace(name))
		if h == "" {
			continue
		}
		p.blockedHosts[h] = true
	}
}
func (p *Policy) IsBlockedHost(host string) bool {
	h := strings.ToLower(strings.TrimSpace(host))
	if h == "" || h == "localhost" || strings.HasSuffix(h, ".localhost") {
		return true
	}
	return p.blockedHosts[h]
}
func (p *Policy) StrictEnv() bool {
	return len(p.cidrs) > 0 || len(p.hosts) > 0 || len(p.ports) > 0
}
func (p *Policy) StrictCIDRs() bool { return len(p.cidrs) > 0 }
func (p *Policy) StrictPorts() bool { return len(p.ports) > 0 }
func (p *Policy) AllowedCIDRs() []netip.Prefix {
	out := make([]netip.Prefix, len(p.cidrs))
	copy(out, p.cidrs)
	return out
}
func (p *Policy) AllowedHosts() []string {
	out := make([]string, 0, len(p.hosts))
	for h := range p.hosts {
		out = append(out, h)
	}
	slices.Sort(out)
	return out
}
func (p *Policy) AllowedPorts() []uint16 {
	out := make([]uint16, 0, len(p.ports))
	for port := range p.ports {
		out = append(out, port)
	}
	slices.Sort(out)
	return out
}
func (p *Policy) PortAllowed(port uint16) bool {
	if port == 0 {
		return false
	}
	if len(p.ports) > 0 {
		return p.ports[port]
	}
	return !blockedInfraPorts[port]
}
func (p *Policy) CheckTargetIP(ip netip.Addr) bool {
	return p.allowedAddress(ip, "target")
}
func (p *Policy) Target(raw string) error {
	u, err := url.Parse(raw)
	if err != nil || !validation.URLLength(raw) || u.Host == "" || u.User != nil || u.RawQuery != "" || u.ForceQuery || u.Fragment != "" || (u.Scheme != "http" && u.Scheme != "https") || strings.ContainsAny(raw, "\\\r\n") {
		return apperrors.TargetNotAllowed
	}
	port := u.Port()
	if port == "" {
		port = "80"
		if u.Scheme == "https" {
			port = "443"
		}
	}
	number, err := strconv.ParseUint(port, 10, 16)
	if err != nil || !p.PortAllowed(uint16(number)) {
		return apperrors.TargetNotAllowed
	}
	host := strings.ToLower(u.Hostname())
	if host == "" {
		return apperrors.TargetNotAllowed
	}
	if ip, err := netip.ParseAddr(host); err == nil {
		if p.allowedAddress(ip, "target") {
			return nil
		}
		return apperrors.TargetNotAllowed
	}
	if net.ParseIP(host) != nil {
		return apperrors.TargetNotAllowed
	}
	if p.IsBlockedHost(host) {
		return apperrors.TargetNotAllowed
	}
	if len(p.hosts) > 0 {
		if p.hosts[host] {
			return nil
		}
		return apperrors.TargetNotAllowed
	}
	return nil
}
func validHTTPSURL(raw string) (*url.URL, bool) {
	u, err := url.Parse(raw)
	ok := err == nil && validation.URLLength(raw) && u.Scheme == "https" && u.Host != "" && u.User == nil && u.Fragment == "" && !strings.ContainsAny(raw, "\\\r\n")
	return u, ok
}
func allowedURL(raw string, allowed map[string]bool) bool {
	u, ok := validHTTPSURL(raw)
	return ok && allowed[u.Scheme+"://"+strings.ToLower(u.Host)]
}
func (p *Policy) Video(raw string) error {
	if len(p.cdn) > 0 {
		if !allowedURL(raw, p.cdn) {
			return validation.Error("source_url", "URL_NOT_ALLOWED", "URL video phải thuộc CDN HTTPS được cấu hình cho phép.")
		}
		return nil
	}
	u, ok := validHTTPSURL(raw)
	if !ok {
		return validation.Error("source_url", "URL_NOT_ALLOWED", "URL video phải là địa chỉ HTTPS công khai hợp lệ.")
	}
	host := strings.ToLower(u.Hostname())
	if host == "" || host == "localhost" || strings.HasSuffix(host, ".localhost") {
		return validation.Error("source_url", "URL_NOT_ALLOWED", "URL video phải là địa chỉ HTTPS công khai hợp lệ.")
	}
	if ip, err := netip.ParseAddr(host); err == nil && !p.allowedAddress(ip, "video") {
		return validation.Error("source_url", "URL_NOT_ALLOWED", "URL video phải là địa chỉ HTTPS công khai hợp lệ.")
	}
	return nil
}
func (p *Policy) Thumbnail(raw string) error {
	if strings.HasPrefix(raw, "/assets/") {
		u, err := url.Parse(raw)
		if err == nil && validation.URLLength(raw) && u.RawQuery == "" && u.Fragment == "" && !strings.Contains(u.Path, "\\") && path.Clean(u.Path) == u.Path && strings.HasPrefix(u.Path, "/assets/") {
			return nil
		}
	}
	if strings.HasPrefix(raw, "/media/thumbnails/") && storage.ValidKey(strings.TrimPrefix(raw, "/media/thumbnails/")) {
		return nil
	}
	if allowedURL(raw, p.media) {
		return nil
	}
	return validation.Error("thumbnail_url", "URL_NOT_ALLOWED", "URL thumbnail không hợp lệ hoặc chưa được cho phép.")
}
func HealthPath(raw string) error {
	u, err := url.ParseRequestURI(raw)
	if err != nil || len(raw) > 255 || !strings.HasPrefix(raw, "/") || strings.HasPrefix(raw, "//") || u.Host != "" || u.RawQuery != "" || u.ForceQuery || u.Fragment != "" || strings.ContainsAny(u.Path, "\\?#\r\n") || strings.HasPrefix(u.Path, "//") {
		return validation.Error("config.health_check_path", "INVALID", "Health path phải là đường dẫn cùng origin.")
	}
	return nil
}
