import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { AdminShell } from '@/components/admin/AdminShell'
import { ADMIN_LOGIN_PATH, ADMIN_SESSION_COOKIE } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'Quản trị — KaizenGo Showcase',
  robots: { index: false, follow: false },
}

export default async function AdminDashboardLayout({
  children,
}: {
  children: ReactNode
}) {
  const cookieStore = await cookies()
  const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value

  if (!session) {
    redirect(ADMIN_LOGIN_PATH)
  }

  return <AdminShell>{children}</AdminShell>
}
