'use client'

import {
  AppstoreOutlined,
  CloseOutlined,
  DownOutlined,
  ExportOutlined,
  FolderOutlined,
  KeyOutlined,
  LogoutOutlined,
  MenuOutlined,
  UserOutlined,
} from '@ant-design/icons'
import {
  Alert,
  App as AntdApp,
  Button,
  ConfigProvider,
  Drawer,
  Dropdown,
  Form,
  Input,
  Modal,
  type MenuProps,
} from 'antd'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { ADMIN_LOGIN_PATH } from '@/lib/auth'
import { apiRequest, errorMessage } from '@/services/apiClient'
import { adminTheme } from '@/theme/antdTheme'
import type { AdminUserRecord } from '@/types/admin'

const NAV_ITEMS = [
  { key: '/admin/demos', label: 'Demo', shortLabel: 'Demo', icon: AppstoreOutlined },
  { key: '/admin/categories', label: 'Danh mục', shortLabel: 'Danh mục', icon: FolderOutlined },
  { key: '/admin/users', label: 'Tài khoản Admin', shortLabel: 'Tài khoản', icon: UserOutlined },
]

function getInitials(username: string): string {
  const clean = username.trim()
  if (!clean) return 'AD'
  return clean.slice(0, 2).toUpperCase()
}

export function AdminShell({
  admin,
  children,
}: {
  admin: AdminUserRecord
  children: ReactNode
}) {
  const { message } = AntdApp.useApp()
  const pathname = usePathname()
  const router = useRouter()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [passwordModalOpen, setPasswordModalOpen] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordForm] = Form.useForm<{ password: string; confirmPassword: string }>()

  const activeNav =
    NAV_ITEMS.find(
      (item) =>
        pathname === item.key ||
        (item.key === '/admin/demos' && pathname === '/admin')
    ) ?? NAV_ITEMS[0]

  const handleLogout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' })
      setMobileMenuOpen(false)
      router.replace(ADMIN_LOGIN_PATH)
      router.refresh()
    } catch (error) {
      message.error(errorMessage(error))
    }
  }

  const handleChangeOwnPassword = async () => {
    const values = await passwordForm.validateFields()
    setSavingPassword(true)
    try {
      await apiRequest(`/admin/users/${admin.id}/password`, {
        method: 'PATCH',
        body: { password: values.password },
      })
      message.success('Đã đổi mật khẩu. Vui lòng đăng nhập lại.')
      passwordForm.resetFields()
      setPasswordModalOpen(false)
      router.replace(ADMIN_LOGIN_PATH)
      router.refresh()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setSavingPassword(false)
    }
  }

  const accountMenuItems: MenuProps['items'] = [
    {
      key: 'password',
      icon: <KeyOutlined />,
      label: 'Đổi mật khẩu',
      onClick: () => {
        passwordForm.resetFields()
        setPasswordModalOpen(true)
      },
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Đăng xuất',
      danger: true,
      onClick: handleLogout,
    },
  ]

  const renderSidebarNav = (isDrawer = false) => (
    <div className="h-full flex flex-col justify-between bg-[#F0F3F3]">
      <div>
        {/* Brand Row matching 56px Topbar */}
        <div className="h-[56px] px-3.5 flex items-center justify-between border-b border-[#E8ECEE]">
          <Link
            href="/admin/demos"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5 min-w-0"
          >
            <div className="relative w-[52px] h-[30px] rounded-[6px] bg-white overflow-hidden shrink-0">
              <img
                src="/assets/logo-kaizengo.png"
                alt="KaizenGo"
                className="absolute -left-[12px] top-0 w-[76px] h-[30px] max-w-none object-contain"
              />
            </div>
            <div className="leading-tight min-w-0">
              <div className="text-[13.5px] leading-[17px] font-semibold text-[#161616]">
                Showcase
              </div>
              <div className="text-[11px] leading-[14px] text-[#58636B]">
                Quản trị
              </div>
            </div>
          </Link>

          {isDrawer && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Đóng menu quản trị"
              className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] text-[#58636B] hover:text-[#161616] hover:bg-white/70 cursor-pointer"
            >
              <CloseOutlined className="text-[14px]" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav aria-label="Điều hướng quản trị" className="p-3 flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = item.key === activeNav.key
            return (
              <Link
                key={item.key}
                href={item.key}
                onClick={() => setMobileMenuOpen(false)}
                className={`h-[38px] px-3 rounded-[6px] flex items-center gap-2.5 text-[13.5px] leading-[20px] transition-colors ${
                  isActive
                    ? 'bg-white border border-[#D9DEDF] text-[#161616] font-semibold'
                    : 'border border-transparent text-[#2D3339] hover:bg-white/60 font-medium'
                }`}
              >
                <Icon
                  className={`text-[15px] ${
                    isActive ? 'text-[#DD3333]' : 'text-[#58636B]'
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Bottom Footer: Only "Xem trang Public" */}
      <div className="p-3">
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="h-[38px] px-3 rounded-[6px] bg-white border border-[#D9DEDF] hover:border-[#58636B] text-[#2D3339] hover:text-[#161616] flex items-center gap-2 text-[13px] font-medium transition-colors"
        >
          <ExportOutlined className="text-[14px]" />
          <span>Xem trang Public</span>
        </Link>
      </div>
    </div>
  )

  return (
    <ConfigProvider theme={adminTheme}>
      <div className="min-h-screen flex bg-[#F4F6F7]">
        {/* Desktop Sidebar (Template B: 220px light gray #F0F3F3) */}
        <aside className="hidden lg:block w-[220px] shrink-0 bg-[#F0F3F3] border-r border-[#D9DEDF] sticky top-0 h-screen">
          {renderSidebarNav(false)}
        </aside>

        {/* Right Main Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Topbar (Template A: 56px white, Breadcrumb left, Account dropdown right) */}
          <header className="h-[56px] bg-white px-4 lg:px-7 flex items-center justify-between border-b border-[#E8ECEE] sticky top-0 z-20">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Mở menu quản trị"
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 -ml-1 rounded-[6px] text-[#161616] hover:bg-[#F0F3F3] cursor-pointer"
              >
                <MenuOutlined className="text-[17px]" />
              </button>

              {/* Mobile compact brand + active page */}
              <div className="flex lg:hidden items-center gap-2 min-w-0">
                <div className="relative w-[44px] h-[26px] rounded-[4px] bg-white overflow-hidden shrink-0">
                  <img
                    src="/assets/logo-kaizengo.png"
                    alt="KaizenGo"
                    className="absolute -left-[10px] top-0 w-[64px] h-[26px] max-w-none object-contain"
                  />
                </div>
                <span className="text-[13.5px] font-semibold text-[#161616] truncate">
                  {activeNav.shortLabel}
                </span>
              </div>

              {/* Desktop Breadcrumb */}
              <nav aria-label="Breadcrumb" className="hidden lg:flex items-center gap-2 text-[13px]">
                <span className="text-[#58636B]">Quản trị Showcase</span>
                <span className="text-[#859099]">/</span>
                <span className="font-semibold text-[#161616]">{activeNav.label}</span>
              </nav>
            </div>

            {/* Account Dropdown */}
            <Dropdown
              menu={{ items: accountMenuItems }}
              trigger={['click']}
              placement="bottomRight"
            >
              <button
                type="button"
                aria-label={`Tài khoản ${admin.username}`}
                className="inline-flex items-center gap-2 h-[34px] px-2 lg:px-2.5 rounded-[6px] bg-[#F4F6F7] border border-[#E8ECEE] hover:border-[#D9DEDF] transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center justify-center w-[22px] h-[22px] rounded-[4px] bg-[#161616] text-white text-[10px] font-semibold shrink-0">
                  {getInitials(admin.username)}
                </span>
                <span className="hidden sm:inline text-[12.5px] font-medium text-[#161616] max-w-[140px] truncate">
                  {admin.username}
                </span>
                <DownOutlined className="hidden sm:inline text-[10px] text-[#58636B]" />
              </button>
            </Dropdown>
          </header>

          {/* Main Content */}
          <main className="flex-1 p-4 sm:p-6 lg:p-7">{children}</main>
        </div>

        {/* Mobile Drawer */}
        <Drawer
          open={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          placement="left"
          closable={false}
          styles={{
            wrapper: { width: 276 },
            body: { padding: 0 },
          }}
        >
          {renderSidebarNav(true)}
        </Drawer>

        {/* Change Own Password Modal (D10) */}
        <Modal
          title={`Đổi mật khẩu - ${admin.username}`}
          open={passwordModalOpen}
          onCancel={() => setPasswordModalOpen(false)}
          onOk={handleChangeOwnPassword}
          confirmLoading={savingPassword}
          okText="Cập nhật mật khẩu"
          cancelText="Hủy"
          width={480}
          destroyOnHidden
        >
          <Alert
            type="warning"
            showIcon
            message="Đổi mật khẩu sẽ vô hiệu hóa toàn bộ phiên đăng nhập hiện tại của tài khoản này."
            className="!mt-3 !mb-4"
          />
          <Form form={passwordForm} layout="vertical">
            <Form.Item
              name="password"
              label="Mật khẩu mới"
              extra="Tối thiểu 8 ký tự (hỗ trợ Unicode)."
              rules={[
                { required: true, message: 'Vui lòng nhập mật khẩu mới' },
                {
                  validator: async (_, value: string) => {
                    if (value && (Array.from(value).length < 8 || Array.from(value).length > 128)) {
                      throw new Error('Mật khẩu phải có từ 8 đến 128 ký tự')
                    }
                  },
                },
              ]}
            >
              <Input.Password placeholder="Nhập mật khẩu mới" autoComplete="new-password" />
            </Form.Item>

            <Form.Item
              name="confirmPassword"
              label="Xác nhận mật khẩu mới"
              dependencies={['password']}
              rules={[
                { required: true, message: 'Vui lòng xác nhận mật khẩu mới' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('password') === value) {
                      return Promise.resolve()
                    }
                    return Promise.reject(new Error('Mật khẩu xác nhận không khớp'))
                  },
                }),
              ]}
            >
              <Input.Password placeholder="Nhập lại mật khẩu mới" autoComplete="new-password" />
            </Form.Item>
          </Form>
        </Modal>
      </div>
    </ConfigProvider>
  )
}
