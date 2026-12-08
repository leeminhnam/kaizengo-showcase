import type { Metadata } from 'next'
import { currentAdmin } from '@/services/serverApi'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { AdminShell } from '@/components/admin/AdminShell'
import { ADMIN_LOGIN_PATH } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'Quản trị - KaizenGo Showcase',
  robots: { index: false, follow: false },
}

export default async function AdminDashboardLayout({
  children,
}: {
  children: ReactNode
}) {
  const admin = await currentAdmin()
  if (!admin) {
    redirect(ADMIN_LOGIN_PATH)
  }

  return <AdminShell admin={admin}>{children}</AdminShell>
}
