'use client'

import { ExportOutlined } from '@ant-design/icons'
import { Alert, App as AntdApp, Button, ConfigProvider, Form, Input } from 'antd'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { BrandLogo } from '@/components/layout/BrandLogo'
import { getSafeAdminRedirect } from '@/lib/auth'
import { adminTheme } from '@/theme/antdTheme'

interface LoginFormValues {
  username: string
  password: string
}

export default function AdminLoginPage() {
  const router = useRouter()
  const { message } = AntdApp.useApp()
  const [submitting, setSubmitting] = useState(false)
  const [loginError, setLoginError] = useState('')

  const handleFinish = async (values: LoginFormValues) => {
    setSubmitting(true)
    setLoginError('')
    try {
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: values.username.trim(),
          password: values.password,
        }),
      })

      const data = (await response.json().catch(() => null)) as {
        message?: string
      } | null

      if (!response.ok) {
        setLoginError(
          data?.message || 'Tên đăng nhập hoặc mật khẩu không đúng. Kiểm tra lại và thử lại.'
        )
        setSubmitting(false)
        return
      }

      const from = new URLSearchParams(window.location.search).get('from')
      message.success('Đăng nhập thành công')
      router.replace(getSafeAdminRedirect(from))
      router.refresh()
    } catch {
      setLoginError('Không thể kết nối máy chủ. Vui lòng thử lại.')
      setSubmitting(false)
    }
  }

  return (
    <ConfigProvider theme={adminTheme}>
      <div className="min-h-screen bg-[#F4F6F7] flex flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-[420px] bg-white rounded-[10px] border border-[#E8ECEE] p-6 sm:p-8">
          <div className="mb-5">
            <BrandLogo variant="pill" className="!px-0 !w-auto !h-[38px]" />
          </div>

          <h1 className="text-[22px] leading-[28px] font-semibold text-[#161616] tracking-[-0.01em] mb-5">
            Đăng nhập quản trị
          </h1>

          {loginError && (
            <Alert
              type="error"
              showIcon
              message={loginError}
              className="!mb-5"
            />
          )}

          <Form<LoginFormValues>
            layout="vertical"
            onFinish={handleFinish}
            requiredMark={(label, { required }) => (
              <span className="text-[13px] font-medium text-[#161616]">
                {label}
                {required && <span className="text-[#DD3333] ml-0.5">*</span>}
              </span>
            )}
          >
            <Form.Item
              name="username"
              label="Tên đăng nhập"
              rules={[{ required: true, message: 'Vui lòng nhập tên đăng nhập' }]}
              className="!mb-4"
            >
              <Input
                size="large"
                placeholder="Nhập tên đăng nhập"
                autoComplete="username"
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="Mật khẩu"
              rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
              className="!mb-6"
            >
              <Input.Password
                size="large"
                placeholder="Nhập mật khẩu"
                autoComplete="current-password"
              />
            </Form.Item>

            <div className="flex flex-col gap-2.5">
              <Button
                type="primary"
                htmlType="submit"
                size="large"
                block
                loading={submitting}
              >
                Đăng nhập
              </Button>

              <Link href="/" className="w-full">
                <Button
                  size="large"
                  block
                  icon={<ExportOutlined />}
                >
                  Quay về trang Public
                </Button>
              </Link>
            </div>
          </Form>
        </div>
      </div>
    </ConfigProvider>
  )
}
