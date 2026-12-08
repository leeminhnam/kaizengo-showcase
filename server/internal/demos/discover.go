package demos

import (
	"context"
	"github.com/gin-gonic/gin"
	"html"
	"io"
	"net"
	"net/http"
	"net/netip"
	"showcase/internal/apperrors"
	"showcase/internal/httpx"
	"showcase/internal/validation"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"
)

const (
	maxDiscoverHosts    = 256
	maxDiscoverPorts    = 8
	discoverWorkers     = 48
	discoverCooldown    = 5 * time.Second
	discoverTotalLimit  = 12 * time.Second
	discoverDialTimeout = 350 * time.Millisecond
	discoverHTTPTimeout = 2 * time.Second
)

var defaultDiscoverPorts = []uint16{80, 3000, 5173, 8080}

type DiscoverRequest struct {
	CIDR  string   `json:"cidr"`
	Ports []uint16 `json:"ports"`
}

type DiscoveredTarget struct {
	URL        string `json:"url"`
	Host       string `json:"host"`
	Port       uint16 `json:"port"`
	StatusCode int    `json:"status_code"`
	Title      string `json:"title,omitempty"`
}

type DiscoverResponse struct {
	Items        []DiscoveredTarget `json:"items"`
	StrictEnv    bool               `json:"strict_env"`
	ScannedHosts int                `json:"scanned_hosts"`
	Ports        []uint16           `json:"ports"`
}

func (c *Controller) Discover(ctx *gin.Context) {
	if _, ok := httpx.Query(ctx); !ok {
		return
	}
	var req DiscoverRequest
	if !httpx.DecodeJSON(ctx, &req) {
		return
	}
	result, err := c.service.Discover(ctx.Request.Context(), req)
	if err != nil {
		httpx.Error(ctx, err)
		return
	}
	httpx.Data(ctx, 200, result)
}

func (s *Service) resolveDiscoverPorts(requested []uint16) ([]uint16, error) {
	if len(requested) == 0 {
		if s.policy.StrictPorts() {
			allowed := s.policy.AllowedPorts()
			if len(allowed) > maxDiscoverPorts {
				allowed = allowed[:maxDiscoverPorts]
			}
			return allowed, nil
		}
		out := make([]uint16, len(defaultDiscoverPorts))
		copy(out, defaultDiscoverPorts)
		return out, nil
	}
	if len(requested) > maxDiscoverPorts {
		return nil, validation.Error("ports", "TOO_MANY", "Tối đa 8 cổng mỗi lần quét.")
	}
	seen := make(map[uint16]bool, len(requested))
	ports := make([]uint16, 0, len(requested))
	for _, port := range requested {
		if !s.policy.PortAllowed(port) {
			if s.policy.StrictPorts() {
				return nil, validation.Error("ports", "PORT_NOT_ALLOWED", "Cổng "+strconv.Itoa(int(port))+" không nằm trong DEMO_ALLOWED_PORTS.")
			}
			return nil, validation.Error("ports", "PORT_NOT_ALLOWED", "Cổng "+strconv.Itoa(int(port))+" bị chặn vì thuộc nhóm hạ tầng/PLC.")
		}
		if !seen[port] {
			seen[port] = true
			ports = append(ports, port)
		}
	}
	return ports, nil
}

func expandIPv4Prefix(prefix netip.Prefix, limit int) []netip.Addr {
	prefix = prefix.Masked()
	addr := prefix.Addr()
	if !addr.Is4() {
		return nil
	}
	bits := prefix.Bits()
	total := 1 << (32 - bits)
	skipEnds := bits < 31
	out := make([]netip.Addr, 0, min(total, limit))
	for i := 0; i < total && len(out) < limit; i++ {
		if !(skipEnds && (i == 0 || i == total-1)) {
			out = append(out, addr)
		}
		addr = addr.Next()
	}
	return out
}

func (s *Service) resolveDiscoverTargets(ctx context.Context, rawCIDR string) ([]string, error) {
	blocked := s.policy.BlockedIPs(ctx)
	seen := map[string]bool{}
	targets := make([]string, 0)
	addIP := func(ip netip.Addr) bool {
		ip = ip.Unmap()
		if blocked[ip] || !s.policy.CheckTargetIP(ip) {
			return false
		}
		key := ip.String()
		if !seen[key] {
			seen[key] = true
			targets = append(targets, key)
		}
		return true
	}

	cidr := strings.TrimSpace(rawCIDR)
	if cidr != "" {
		prefix, err := netip.ParsePrefix(cidr)
		if err != nil || !prefix.Addr().Is4() {
			return nil, validation.Error("cidr", "INVALID", "Dải mạng phải là IPv4 CIDR hợp lệ (ví dụ 192.168.1.0/24).")
		}
		if prefix.Bits() < 24 {
			return nil, validation.Error("cidr", "TOO_WIDE", "Chỉ cho phép quét tối đa một subnet /24 (tối đa 254 máy).")
		}
		expanded := expandIPv4Prefix(prefix, maxDiscoverHosts)
		allowedCount := 0
		for _, ip := range expanded {
			if addIP(ip) {
				allowedCount++
			}
		}
		if allowedCount == 0 {
			if s.policy.StrictCIDRs() {
				return nil, validation.Error("cidr", "CIDR_NOT_ALLOWED", "Dải mạng không nằm trong DEMO_ALLOWED_CIDRS đã cấu hình.")
			}
			return nil, validation.Error("cidr", "CIDR_NOT_ALLOWED", "Chỉ cho phép quét dải IP LAN nội bộ (10.x, 172.16-31.x, 192.168.x).")
		}
		return targets, nil
	}

	if s.policy.StrictCIDRs() || len(s.policy.AllowedHosts()) > 0 {
		for _, host := range s.policy.AllowedHosts() {
			if !s.policy.IsBlockedHost(host) && !seen[host] {
				seen[host] = true
				targets = append(targets, host)
			}
		}
		for _, prefix := range s.policy.AllowedCIDRs() {
			if len(targets) >= maxDiscoverHosts {
				break
			}
			if !prefix.Addr().Is4() || prefix.Bits() < 24 {
				continue
			}
			for _, ip := range expandIPv4Prefix(prefix, maxDiscoverHosts-len(targets)) {
				addIP(ip)
			}
		}
		if len(targets) == 0 {
			return nil, validation.Error("cidr", "CIDR_NOT_ALLOWED", "Nhập dải mạng /24 nằm trong DEMO_ALLOWED_CIDRS để quét.")
		}
		return targets, nil
	}
	return nil, validation.Error("cidr", "REQUIRED", "Nhập dải mạng LAN cần quét (ví dụ 192.168.1.0/24).")
}

func (s *Service) Discover(ctx context.Context, req DiscoverRequest) (DiscoverResponse, error) {
	select {
	case s.discovers <- struct{}{}:
		defer func() { <-s.discovers }()
	default:
		return DiscoverResponse{}, apperrors.Busy
	}

	s.discoverMu.Lock()
	if !s.lastDiscover.IsZero() && time.Since(s.lastDiscover) < discoverCooldown {
		s.discoverMu.Unlock()
		return DiscoverResponse{}, apperrors.Busy
	}
	s.discoverMu.Unlock()

	ports, err := s.resolveDiscoverPorts(req.Ports)
	if err != nil {
		return DiscoverResponse{}, err
	}
	hosts, err := s.resolveDiscoverTargets(ctx, req.CIDR)
	if err != nil {
		return DiscoverResponse{}, err
	}

	s.discoverMu.Lock()
	s.lastDiscover = time.Now()
	s.discoverMu.Unlock()

	scanCtx, cancel := context.WithTimeout(ctx, discoverTotalLimit)
	defer cancel()

	type probeJob struct {
		host string
		port uint16
	}
	jobs := make(chan probeJob)
	var mu sync.Mutex
	items := make([]DiscoveredTarget, 0)
	client := s.policy.Client("target")
	client.Timeout = discoverHTTPTimeout
	blocked := s.policy.BlockedIPs(scanCtx)

	var wg sync.WaitGroup
	workerCount := min(discoverWorkers, len(hosts)*len(ports))
	for i := 0; i < workerCount; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for job := range jobs {
				if scanCtx.Err() != nil {
					return
				}
				if found, ok := s.probeHTTPTarget(scanCtx, client, blocked, job.host, job.port); ok {
					mu.Lock()
					items = append(items, found)
					mu.Unlock()
				}
			}
		}()
	}

enqueue:
	for _, host := range hosts {
		for _, port := range ports {
			select {
			case <-scanCtx.Done():
				break enqueue
			case jobs <- probeJob{host: host, port: port}:
			}
		}
	}
	close(jobs)
	wg.Wait()

	slices.SortFunc(items, func(a, b DiscoveredTarget) int {
		if a.Host != b.Host {
			return strings.Compare(a.Host, b.Host)
		}
		if a.Port < b.Port {
			return -1
		}
		if a.Port > b.Port {
			return 1
		}
		return 0
	})

	return DiscoverResponse{
		Items:        items,
		StrictEnv:    s.policy.StrictEnv(),
		ScannedHosts: len(hosts),
		Ports:        ports,
	}, nil
}

func (s *Service) probeHTTPTarget(ctx context.Context, client *http.Client, blocked map[netip.Addr]bool, host string, port uint16) (DiscoveredTarget, bool) {
	dialHost := host
	if ip, err := netip.ParseAddr(host); err == nil {
		if blocked[ip.Unmap()] || !s.policy.CheckTargetIP(ip) {
			return DiscoveredTarget{}, false
		}
	} else {
		resolveCtx, cancel := context.WithTimeout(ctx, discoverDialTimeout)
		ips, err := net.DefaultResolver.LookupNetIP(resolveCtx, "ip", host)
		cancel()
		if err != nil || len(ips) == 0 {
			return DiscoveredTarget{}, false
		}
		for _, ip := range ips {
			if blocked[ip.Unmap()] || !s.policy.CheckTargetIP(ip) {
				return DiscoveredTarget{}, false
			}
		}
		dialHost = ips[0].Unmap().String()
	}

	dialer := net.Dialer{Timeout: discoverDialTimeout}
	conn, err := dialer.DialContext(ctx, "tcp", net.JoinHostPort(dialHost, strconv.Itoa(int(port))))
	if err != nil {
		return DiscoveredTarget{}, false
	}
	conn.Close()

	scheme := "http"
	if port == 443 {
		scheme = "https"
	}
	targetURL := scheme + "://" + host
	if (scheme == "http" && port != 80) || (scheme == "https" && port != 443) {
		targetURL += ":" + strconv.Itoa(int(port))
	}

	reqCtx, cancel := context.WithTimeout(ctx, discoverHTTPTimeout)
	defer cancel()
	req, err := http.NewRequestWithContext(reqCtx, http.MethodGet, targetURL+"/", nil)
	if err != nil {
		return DiscoveredTarget{}, false
	}
	req.Header.Set("User-Agent", "ShowcaseDiscover/1.0")
	req.Header.Set("Accept", "text/html,application/xhtml+xml,*/*;q=0.8")
	res, err := client.Do(req)
	if err != nil {
		return DiscoveredTarget{}, false
	}
	defer res.Body.Close()

	body, _ := io.ReadAll(io.LimitReader(res.Body, 16*1024))
	title := extractHTMLTitle(string(body))
	return DiscoveredTarget{
		URL:        targetURL,
		Host:       host,
		Port:       port,
		StatusCode: res.StatusCode,
		Title:      title,
	}, true
}

func extractHTMLTitle(body string) string {
	lower := strings.ToLower(body)
	start := strings.Index(lower, "<title")
	if start < 0 {
		return ""
	}
	gt := strings.IndexByte(lower[start:], '>')
	if gt < 0 {
		return ""
	}
	contentStart := start + gt + 1
	end := strings.Index(lower[contentStart:], "</title>")
	if end < 0 {
		return ""
	}
	cleaned := strings.Join(strings.Fields(html.UnescapeString(body[contentStart:contentStart+end])), " ")
	runes := []rune(cleaned)
	if len(runes) > 120 {
		return string(runes[:120])
	}
	return cleaned
}
