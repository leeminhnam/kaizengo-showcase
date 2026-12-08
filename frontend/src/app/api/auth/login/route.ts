import { NextResponse } from 'next/server'

// Legacy mock endpoints are retired. Only Go may issue session cookies.
export async function POST() {
  return NextResponse.json({ message: 'Sử dụng /api/v1/auth/login.' }, { status: 410 })
}
