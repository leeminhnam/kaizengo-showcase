export const ADMIN_SESSION_COOKIE = 'kaizengo_admin_session'
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 24 // 24 giờ
export const ADMIN_LOGIN_PATH = '/admin/login'
export const ADMIN_DEFAULT_PATH = '/admin/demos'

/**
 * Chỉ cho phép redirect nội bộ về các trang /admin/* (tránh open redirect).
 */
export function getSafeAdminRedirect(rawPath: string | null | undefined): string {
  if (!rawPath) return ADMIN_DEFAULT_PATH
  if (
    !rawPath.startsWith('/admin') ||
    rawPath.startsWith('//') ||
    rawPath === ADMIN_LOGIN_PATH ||
    rawPath.startsWith(`${ADMIN_LOGIN_PATH}?`)
  ) {
    return ADMIN_DEFAULT_PATH
  }
  return rawPath
}
