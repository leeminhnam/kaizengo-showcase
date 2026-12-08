import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json({ message: 'Sử dụng /api/v1/auth/logout.' }, { status: 410 })
}
