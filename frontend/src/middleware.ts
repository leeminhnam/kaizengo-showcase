import { NextResponse, type NextRequest } from 'next/server'

function backendOrigin() {
  return (process.env.INTERNAL_API_BASE_URL || 'http://127.0.0.1:8080/api/v1')
    .replace(/\/$/, '')
    .replace(/\/api\/v1$/, '')
}

export function middleware(request: NextRequest) {
  const target = new URL(backendOrigin())
  target.pathname = request.nextUrl.pathname
  target.search = request.nextUrl.search
  return NextResponse.rewrite(target)
}

export const config = {
  matcher: ['/demo/:path*'],
}
