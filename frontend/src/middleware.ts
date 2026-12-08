import { NextResponse, type NextRequest } from 'next/server'
import {
  ADMIN_DEFAULT_PATH,
  ADMIN_LOGIN_PATH,
  ADMIN_SESSION_COOKIE,
} from '@/lib/auth'

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const session = request.cookies.get(ADMIN_SESSION_COOKIE)?.value
  const isLoginPage = pathname === ADMIN_LOGIN_PATH

  if (isLoginPage) {
    if (session) {
      return NextResponse.redirect(new URL(ADMIN_DEFAULT_PATH, request.url))
    }
    return NextResponse.next()
  }

  if (!session) {
    const loginUrl = new URL(ADMIN_LOGIN_PATH, request.url)
    if (pathname !== '/admin') {
      loginUrl.searchParams.set('from', `${pathname}${search}`)
    }
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*'],
}
