import { NextResponse } from 'next/server'
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_MAX_AGE } from '@/lib/auth'

interface LoginRequestBody {
  username?: unknown
  password?: unknown
}

export async function POST(request: Request) {
  let body: LoginRequestBody
  try {
    body = (await request.json()) as LoginRequestBody
  } catch {
    return NextResponse.json(
      { message: 'Dữ liệu đăng nhập không hợp lệ.' },
      { status: 400 }
    )
  }

  const username = typeof body.username === 'string' ? body.username.trim() : ''
  const password = typeof body.password === 'string' ? body.password : ''

  if (!username || !password) {
    return NextResponse.json(
      { message: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' },
      { status: 400 }
    )
  }

  // TODO: Khi tích hợp backend thật, gọi API_ENDPOINTS.auth.login ở đây
  // và lưu accessToken / session token trả về từ BE vào cookie HttpOnly bên dưới.
  const isValidMockUser =
    (username === 'admin-demo' || username === 'admin') &&
    password === 'admin123'

  if (!isValidMockUser) {
    return NextResponse.json(
      { message: 'Tên đăng nhập hoặc mật khẩu không chính xác.' },
      { status: 401 }
    )
  }

  const response = NextResponse.json({
    ok: true,
    user: { username },
  })

  response.cookies.set(ADMIN_SESSION_COOKIE, username, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ADMIN_SESSION_MAX_AGE,
  })

  return response
}
