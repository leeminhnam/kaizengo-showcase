package networkpolicy

import (
	"context"
	"errors"
	"net"
	"net/http"
	"net/netip"
	"net/url"
	"showcase/internal/apperrors"
	"strings"
	"time"
)

var specialNetworks = []netip.Prefix{netip.MustParsePrefix("100.64.0.0/10"), netip.MustParsePrefix("192.0.0.0/24"), netip.MustParsePrefix("192.0.2.0/24"), netip.MustParsePrefix("198.18.0.0/15"), netip.MustParsePrefix("198.51.100.0/24"), netip.MustParsePrefix("203.0.113.0/24"), netip.MustParsePrefix("240.0.0.0/4"), netip.MustParsePrefix("2001:db8::/32"), netip.MustParsePrefix("64:ff9b::/96")}

func (p *Policy) allowedAddress(ip netip.Addr, kind string) bool {
	ip = ip.Unmap()
	if !ip.IsValid() || !ip.IsGlobalUnicast() || ip.IsLoopback() || ip.IsLinkLocalUnicast() {
		return false
	}
	for _, prefix := range specialNetworks {
		if prefix.Contains(ip) {
			return false
		}
	}
	if kind == "target" {
		if len(p.cidrs) > 0 {
			for _, prefix := range p.cidrs {
				if prefix.Contains(ip) {
					return true
				}
			}
			return false
		}
		return ip.IsPrivate()
	}
	return !ip.IsPrivate()
}
func (p *Policy) BlockedIPs(ctx context.Context) map[netip.Addr]bool {
	return p.blockedIPSet(ctx, net.DefaultResolver.LookupNetIP)
}
func (p *Policy) blockedIPSet(ctx context.Context, lookup func(context.Context, string, string) ([]netip.Addr, error)) map[netip.Addr]bool {
	now := time.Now()
	p.blockMu.Lock()
	if now.Before(p.blockedUntil) && p.blockedIPs != nil {
		cached := p.blockedIPs
		p.blockMu.Unlock()
		return cached
	}
	hosts := make([]string, 0, len(p.blockedHosts))
	for h := range p.blockedHosts {
		if h != "localhost" {
			hosts = append(hosts, h)
		}
	}
	p.blockMu.Unlock()

	resolved := make(map[netip.Addr]bool)
	resolveCtx, cancel := context.WithTimeout(ctx, 500*time.Millisecond)
	defer cancel()
	for _, h := range hosts {
		if ip, err := netip.ParseAddr(h); err == nil {
			resolved[ip.Unmap()] = true
			continue
		}
		if ips, err := lookup(resolveCtx, "ip", h); err == nil {
			for _, ip := range ips {
				resolved[ip.Unmap()] = true
			}
		}
	}

	p.blockMu.Lock()
	p.blockedIPs = resolved
	p.blockedUntil = time.Now().Add(30 * time.Second)
	p.blockMu.Unlock()
	return resolved
}
func (p *Policy) pinnedDial(kind string, lookup func(context.Context, string, string) ([]netip.Addr, error), dial func(context.Context, string, string) (net.Conn, error)) func(context.Context, string, string) (net.Conn, error) {
	return func(ctx context.Context, network, address string) (net.Conn, error) {
		host, port, err := net.SplitHostPort(address)
		if err != nil {
			return nil, apperrors.TargetNotAllowed
		}
		var ips []netip.Addr
		if ip, err := netip.ParseAddr(host); err == nil {
			ips = []netip.Addr{ip}
		} else {
			ips, err = lookup(ctx, "ip", host)
			if err != nil {
				return nil, errors.New("upstream resolution failed")
			}
		}
		if len(ips) == 0 {
			return nil, apperrors.TargetNotAllowed
		}
		var blocked map[netip.Addr]bool
		if kind == "target" {
			blocked = p.blockedIPSet(ctx, lookup)
		}
		for _, ip := range ips {
			addr := ip.Unmap()
			if !p.allowedAddress(addr, kind) || (kind == "target" && blocked[addr]) {
				return nil, apperrors.TargetNotAllowed
			}
		}
		return dial(ctx, network, net.JoinHostPort(ips[0].Unmap().String(), port))
	}
}

type guardedTransport struct {
	policy    *Policy
	kind      string
	transport *http.Transport
}

func (t *guardedTransport) RoundTrip(req *http.Request) (*http.Response, error) {
	if err := t.policy.CheckURL(req.URL, t.kind); err != nil {
		return nil, err
	}
	return t.transport.RoundTrip(req)
}
func (p *Policy) CheckURL(u *url.URL, kind string) error {
	if u == nil {
		return apperrors.TargetNotAllowed
	}
	if kind == "target" {
		copy := *u
		copy.RawQuery = ""
		copy.ForceQuery = false
		return p.Target(copy.String())
	}
	return p.Video(u.String())
}

// Transport never uses environment proxies and validates all DNS answers before
// dialing a literal address. TLS still verifies the original hostname.
func (p *Policy) Transport(kind string) http.RoundTripper {
	d := &net.Dialer{Timeout: 5 * time.Second, KeepAlive: -1}
	transport := &http.Transport{Proxy: nil, DialContext: p.pinnedDial(kind, net.DefaultResolver.LookupNetIP, d.DialContext), DisableKeepAlives: true, TLSHandshakeTimeout: 5 * time.Second, ResponseHeaderTimeout: 10 * time.Second, MaxResponseHeaderBytes: 64 * 1024, MaxConnsPerHost: 2}
	return &guardedTransport{policy: p, kind: kind, transport: transport}
}
func (p *Policy) Client(kind string) *http.Client {
	return &http.Client{Transport: p.Transport(kind), CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
}
func effectivePort(u *url.URL) string {
	if port := u.Port(); port != "" {
		return port
	}
	if strings.EqualFold(u.Scheme, "https") {
		return "443"
	}
	if strings.EqualFold(u.Scheme, "http") {
		return "80"
	}
	return ""
}
func SameOrigin(a, b *url.URL) bool {
	return a != nil && b != nil && strings.EqualFold(a.Scheme, b.Scheme) && strings.EqualFold(a.Hostname(), b.Hostname()) && effectivePort(a) == effectivePort(b)
}
