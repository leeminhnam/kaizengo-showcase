'use client'

import { MoreOutlined } from '@ant-design/icons'
import { App as AntdApp, Dropdown, Form, Input, Modal, Switch } from 'antd'
import type { MenuProps } from 'antd'
import { useEffect, useState } from 'react'
import { Button, Card } from '@/components/ui'
import { INITIAL_USERS } from '@/data/adminMock'
import type { AdminUserRecord } from '@/types/admin'

interface UserFormValues {
  username: string
  password?: string
  is_active: boolean
}

function formatLastLogin(iso: string | null): string {
  if (!iso) return 'Chưa đăng nhập'
  const d = new Date(iso)
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const year = d.getFullYear()
  const hours = String(d.getHours()).padStart(2, '0')
  const mins = String(d.getMinutes()).padStart(2, '0')
  return `${day}/${month}/${year} · ${hours}:${mins}`
}

function formatCreatedDate(iso: string): string {
  const d = new Date(iso)
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const year = d.getFullYear()
  return `${day}/${month}/${year}`
}

export function UsersManager() {
  const { message, modal } = AntdApp.useApp()
  const [users, setUsers] = useState<AdminUserRecord[]>(INITIAL_USERS)
  const [createOpen, setCreateOpen] = useState(false)
  const [editing, setEditing] = useState<AdminUserRecord | null>(null)
  const [passwordTarget, setPasswordTarget] = useState<AdminUserRecord | null>(null)
  const [userForm] = Form.useForm<UserFormValues>()
  const [passwordForm] = Form.useForm<{ password: string }>()

  useEffect(() => {
    if (!createOpen) return
    userForm.resetFields()
    if (editing) {
      userForm.setFieldsValue({
        username: editing.username,
        is_active: editing.is_active,
      })
    } else {
      userForm.setFieldsValue({ is_active: true })
    }
  }, [createOpen, editing, userForm])

  useEffect(() => {
    if (!passwordTarget) return
    passwordForm.resetFields()
  }, [passwordTarget, passwordForm])

  const openCreateModal = () => {
    setEditing(null)
    setCreateOpen(true)
  }

  const openEditModal = (record: AdminUserRecord) => {
    setEditing(record)
    setCreateOpen(true)
  }

  const handleSaveUser = async () => {
    const values = await userForm.validateFields()
    const trimmed = values.username.trim()
    const now = new Date().toISOString()

    if (editing) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === editing.id
            ? { ...u, username: trimmed, is_active: values.is_active, updated_at: now }
            : u
        )
      )
      message.success('Đã cập nhật tài khoản')
    } else {
      if (users.some((u) => u.username.toLowerCase() === trimmed.toLowerCase())) {
        message.error('Tên đăng nhập đã tồn tại')
        return
      }
      const nextId = Math.max(0, ...users.map((u) => u.id)) + 1
      setUsers((prev) => [
        ...prev,
        {
          id: nextId,
          username: trimmed,
          is_active: values.is_active,
          last_login_at: null,
          created_at: now,
          updated_at: now,
        },
      ])
      message.success(`Đã thêm tài khoản ${trimmed}`)
    }

    setCreateOpen(false)
  }

  const handleChangePassword = async () => {
    await passwordForm.validateFields()
    if (!passwordTarget) return
    setUsers((prev) =>
      prev.map((u) =>
        u.id === passwordTarget.id ? { ...u, updated_at: new Date().toISOString() } : u
      )
    )
    message.success(`Đã đổi mật khẩu cho ${passwordTarget.username}`)
    passwordForm.resetFields()
    setPasswordTarget(null)
  }

  const confirmToggleStatus = (record: AdminUserRecord) => {
    const nextActive = !record.is_active
    modal.confirm({
      title: nextActive ? 'Kích hoạt tài khoản?' : 'Hủy kích hoạt tài khoản?',
      content: nextActive
        ? `Tài khoản ${record.username} sẽ có thể đăng nhập vào trang quản trị.`
        : `Tài khoản ${record.username} sẽ không thể đăng nhập cho đến khi được kích hoạt lại.`,
      okText: nextActive ? 'Kích hoạt' : 'Hủy kích hoạt',
      cancelText: 'Hủy',
      okButtonProps: { danger: !nextActive },
      onOk: () => {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === record.id
              ? { ...u, is_active: nextActive, updated_at: new Date().toISOString() }
              : u
          )
        )
        message.success(
          nextActive
            ? `Đã kích hoạt tài khoản ${record.username}`
            : `Đã hủy kích hoạt tài khoản ${record.username}`
        )
      },
    })
  }

  const confirmDelete = (record: AdminUserRecord) => {
    modal.confirm({
      title: `Xóa tài khoản ${record.username}?`,
      content: 'Thao tác này không thể hoàn tác.',
      okText: 'Xóa tài khoản',
      cancelText: 'Hủy',
      okButtonProps: { danger: true },
      onOk: () => {
        setUsers((prev) => prev.filter((u) => u.id !== record.id))
        message.success(`Đã xóa tài khoản ${record.username}`)
      },
    })
  }

  const getRowMenu = (record: AdminUserRecord): MenuProps['items'] => [
    {
      key: 'edit',
      label: 'Sửa tài khoản',
      onClick: () => openEditModal(record),
    },
    {
      key: 'password',
      label: 'Đổi mật khẩu',
      onClick: () => {
        setPasswordTarget(record)
      },
    },
    {
      key: 'toggle',
      label: record.is_active ? 'Hủy kích hoạt' : 'Kích hoạt',
      onClick: () => confirmToggleStatus(record),
    },
    { type: 'divider' },
    {
      key: 'delete',
      label: 'Xóa tài khoản',
      danger: true,
      onClick: () => confirmDelete(record),
    },
  ]

  return (
    <div className="w-full">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[36px] font-medium text-[#161616] tracking-[-0.01em]">
            Tài khoản Admin
          </h1>
          <p className="mt-2 text-[14px] leading-[22px] text-[#58636B]">
            Mọi tài khoản đều là quản trị viên. Không phân quyền/RBAC. Dữ liệu minh họa.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={openCreateModal}
          className="!h-[44px] !px-8 !rounded-[6px] !text-[14px] !font-medium shrink-0"
        >
          Thêm tài khoản
        </Button>
      </div>

      {/* Table Card */}
      <Card variant="default" className="mt-7 !rounded-[8px] !bg-white !p-6 overflow-x-auto">
        <div className="min-w-[720px]">
          {/* Header */}
          <div className="grid grid-cols-[1.2fr_1fr_1.1fr_0.9fr_80px] items-center px-4 pb-4 text-[13px] leading-[20px] font-medium text-[#58636B]">
            <span>Tên đăng nhập</span>
            <span>Trạng thái</span>
            <span>Lần đăng nhập cuối</span>
            <span>Ngày tạo</span>
            <span>Thao tác</span>
          </div>

          {/* Bordered Rows */}
          <div className="border border-[#E8EDED] divide-y divide-[#E8EDED]">
            {users.map((user) => (
              <div
                key={user.id}
                className="grid grid-cols-[1.2fr_1fr_1.1fr_0.9fr_80px] items-center px-4 py-6 bg-white hover:bg-[#FAFBFB] transition-colors"
              >
                <div className="text-[14px] leading-[22px] font-medium text-[#161616]">
                  {user.username}
                </div>

                <div>
                  {user.is_active ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-[4px] border border-[#D9DEDF] bg-white text-[12px] leading-[20px] text-[#1E7E34]">
                      Hoạt động
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-[4px] border border-[#D9DEDF] bg-white text-[12px] leading-[20px] text-[#58636B]">
                      Đã vô hiệu hóa
                    </span>
                  )}
                </div>

                <div className="text-[14px] leading-[22px] text-[#161616]">
                  {formatLastLogin(user.last_login_at)}
                </div>

                <div className="text-[14px] leading-[22px] text-[#161616]">
                  {formatCreatedDate(user.created_at)}
                </div>

                <div className="flex justify-center">
                  <Dropdown
                    menu={{ items: getRowMenu(user) }}
                    trigger={['click']}
                    placement="bottomRight"
                  >
                    <button
                      type="button"
                      aria-label={`Thao tác cho ${user.username}`}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] text-[18px] text-[#58636B] hover:bg-[#F0F3F3] hover:text-[#161616] transition-colors cursor-pointer"
                    >
                      <MoreOutlined />
                    </button>
                  </Dropdown>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-6 text-[12px] leading-[18px] text-[#58636B]">
            Dữ liệu prototype; không hiển thị mật khẩu/hash.
          </p>
        </div>
      </Card>

      {/* Add / Edit Account Modal */}
      <Modal
        title={editing ? `Sửa tài khoản — ${editing.username}` : 'Thêm tài khoản Admin'}
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={handleSaveUser}
        okText={editing ? 'Lưu thay đổi' : 'Thêm tài khoản'}
        cancelText="Hủy"
      >
        <Form form={userForm} layout="vertical" className="mt-4">
          <Form.Item
            name="username"
            label="Tên đăng nhập"
            rules={[
              { required: true, message: 'Vui lòng nhập tên đăng nhập' },
              { min: 3, message: 'Tối thiểu 3 ký tự' },
            ]}
          >
            <Input placeholder="vd: new-admin" />
          </Form.Item>

          {!editing && (
            <Form.Item
              name="password"
              label="Mật khẩu"
              rules={[
                { required: true, message: 'Vui lòng nhập mật khẩu' },
                { min: 6, message: 'Tối thiểu 6 ký tự' },
              ]}
            >
              <Input.Password placeholder="Nhập mật khẩu" />
            </Form.Item>
          )}

          <Form.Item name="is_active" label="Hoạt động" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        title={`Đổi mật khẩu — ${passwordTarget?.username ?? ''}`}
        open={Boolean(passwordTarget)}
        onCancel={() => setPasswordTarget(null)}
        onOk={handleChangePassword}
        okText="Cập nhật mật khẩu"
        cancelText="Hủy"
      >
        <Form form={passwordForm} layout="vertical" className="mt-4">
          <Form.Item
            name="password"
            label="Mật khẩu mới"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu mới' },
              { min: 6, message: 'Tối thiểu 6 ký tự' },
            ]}
          >
            <Input.Password placeholder="Nhập mật khẩu mới" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
