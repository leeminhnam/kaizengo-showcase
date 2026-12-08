'use client'

import { MenuOutlined } from '@ant-design/icons'
import { Drawer } from 'antd'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui'

export const ADMIN_SESSION_KEY = 'kaizengo_admin_user'

const NAV_ITEMS = [
  { key: '/admin/demos', label: 'Demo' },
  { key: '/admin/categories', label: 'Danh mục' },
  { key: '/admin/users', label: 'Tài khoản Admin' },
]

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    const saved = sessionStorage.getItem(ADMIN_SESSION_KEY)
    if (!saved) {
      router.replace('/admin/login')
    }
  }, [router])

  const handleLogout = () => {
    sessionStorage.removeItem(ADMIN_SESSION_KEY)
    setMobileMenuOpen(false)
    router.push('/admin/login')
  }

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between bg-white px-5 py-6">
      <div>
        <Link
          href="/admin/demos"
          onClick={() => setMobileMenuOpen(false)}
          className="flex justify-center"
        >
          <img
            src="/assets/logo-kaizengo.png"
            alt="KaizenGo"
            className="h-[48px] w-auto object-contain"
          />
        </Link>

        <div className="mt-5 px-2 text-[19px] leading-[28px] font-semibold text-[#161616]">
          Quản trị Showcase
        </div>

        <nav aria-label="Điều hướng quản trị" className="mt-6 flex flex-col gap-2">
          {NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.key ||
              (item.key === '/admin/demos' && pathname === '/admin')
            return (
              <Link
                key={item.key}
                href={item.key}
                onClick={() => setMobileMenuOpen(false)}
                className={`h-[46px] px-4 rounded-[6px] flex items-center text-[15px] leading-[22px] transition-colors ${
                  isActive
                    ? 'bg-[#F0F3F3] text-[#DD3333] font-medium'
                    : 'text-[#161616] hover:bg-[#F5F7F7] font-normal'
                }`}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-3 pt-6">
        <Button
          href="/"
          variant="outline"
          fullWidth
          className="!h-[44px] !rounded-[6px] !text-[14px]"
        >
          Xem trang Public
        </Button>
        <Button
          variant="outline"
          fullWidth
          onClick={handleLogout}
          className="!h-[44px] !rounded-[6px] !text-[14px]"
        >
          Đăng xuất
        </Button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-[#F0F3F3]">
      {/* Desktop White Sidebar (280px) */}
      <aside className="hidden lg:block w-[280px] shrink-0 bg-white border-r border-[#E8EDED] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top White Bar */}
        <header className="h-[72px] bg-white px-6 lg:px-8 flex items-center justify-between border-b border-[#E8EDED]/60">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Mở menu quản trị"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-[6px] border border-[#D9DEDF] text-[#161616] cursor-pointer"
            >
              <MenuOutlined />
            </button>
            <span className="text-[14px] leading-[22px] font-medium text-[#161616]">
              Quản trị nội dung
            </span>
          </div>

          <span className="text-[14px] leading-[22px] font-normal text-[#58636B]">
            Quản trị viên
          </span>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6 lg:p-8">{children}</main>
      </div>

      {/* Mobile Drawer */}
      <Drawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        placement="left"
        closable={false}
        styles={{
          wrapper: { width: 260 },
          body: { padding: 0 },
        }}
      >
        {sidebarContent}
      </Drawer>
    </div>
  )
}
