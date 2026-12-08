export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
}
export interface Envelope<T> { data: T }
export interface Page<T> extends Envelope<T[]> {
  meta: { page: number; page_size: number; total: number; total_pages: number }
}
export interface FieldError { field: string; code: string; message: string }
export class ApiError extends Error {
  constructor(message: string, public status: number, public data?: { code?: string; errors?: FieldError[] }) {
    super(message)
    this.name = 'ApiError'
  }
}
export async function apiRequest<T>(endpoint: string, options: ApiRequestOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options
  const form = body instanceof FormData
  const requestHeaders = new Headers(headers)
  if (body !== undefined && !form) requestHeaders.set('Content-Type', 'application/json')
  const response = await fetch(`/api/v1${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`, {
    ...rest, credentials: 'same-origin', cache: 'no-store', headers: requestHeaders,
    body: body === undefined ? undefined : form ? body : JSON.stringify(body),
  })
  const payload = response.status === 204 ? undefined : await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && endpoint !== '/auth/login' && typeof window !== 'undefined') {
      window.location.replace(`/admin/login?from=${encodeURIComponent(window.location.pathname)}`)
    }
    throw new ApiError(payload?.message || `Yêu cầu thất bại (${response.status}).`, response.status, payload)
  }
  return payload as T
}
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.data?.errors?.length) {
    return error.data.errors.map(field => `${field.field}: ${field.message}`).join('; ')
  }
  return error instanceof Error ? error.message : 'Không thể kết nối máy chủ.'
}
export const API_ENDPOINTS = {
  auth: { login: '/auth/login', me: '/auth/me', logout: '/auth/logout' },
  categories: '/admin/categories', demos: '/admin/demos', users: '/admin/users',
  demoHealthCheck: (id: number) => `/admin/demos/${id}/health-check`,
} as const
