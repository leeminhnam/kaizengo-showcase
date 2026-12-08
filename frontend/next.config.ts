import type { NextConfig } from 'next'

const backend = (process.env.INTERNAL_API_BASE_URL || 'http://127.0.0.1:8080/api/v1').replace(/\/$/, '')
const nextConfig: NextConfig = {
  reactStrictMode: true,
  skipTrailingSlashRedirect: true,
  output: 'standalone',
  outputFileTracingRoot: process.cwd(),
  distDir: process.env.NEXT_DIST_DIR || '.next',
  async headers() {
    return [
      {
        source: '/assets/:file(hero-bg\\.mp4|hero-bg-mobile\\.mp4|hero-bg-poster\\.jpg)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' },
        ],
      },
    ]
  },
  async rewrites() {
    return [
      { source: '/api/v1/:path*', destination: `${backend}/:path*` },
      { source: '/media/thumbnails/:path*', destination: `${backend.replace(/\/api\/v1$/, '')}/media/thumbnails/:path*` },
    ]
  },
}
export default nextConfig
