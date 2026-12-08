import 'server-only'
import { cookies } from 'next/headers'
import { ApiError, type Envelope } from './apiClient'
import { ADMIN_SESSION_COOKIE } from '@/lib/auth'
import type { AdminUserRecord } from '@/types/admin'

const internalBase = () => (process.env.INTERNAL_API_BASE_URL || 'http://127.0.0.1:8080/api/v1').replace(/\/$/, '')
export async function serverRequest<T>(path: string, session?: string): Promise<T> {
  const res = await fetch(`${internalBase()}${path}`, {
    cache: 'no-store', redirect: 'error',
    headers: session ? { Cookie: `${ADMIN_SESSION_COOKIE}=${session}` } : {},
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(data?.message || 'Không thể tải dữ liệu.', res.status, data)
  return data as T
}
export async function currentAdmin(): Promise<AdminUserRecord | null> {
  const session = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value
  if (!session) return null
  try { return (await serverRequest<Envelope<AdminUserRecord>>('/auth/me', session)).data }
  catch (error) { if (error instanceof ApiError && error.status === 401) return null; throw error }
}
