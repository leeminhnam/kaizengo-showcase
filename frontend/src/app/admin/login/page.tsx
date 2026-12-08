'use client'

import { App as AntdApp, Form, Input } from 'antd'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ADMIN_SESSION_KEY } from '@/components/admin/AdminShell'
import { BrandLogo } from '@/components/layout/BrandLogo'
import { Button } from '@/components/ui'

interface LoginFormValues {
  username: string
  password: string
}

export default function AdminLoginPage() {
  const router = useRouter()
  const { message } = AntdApp.useApp()
  const [submitting, setSubmitting] = useState(false)

  const handleFinish = async (values: LoginFormValues) => {
    setSubmitting(true)
    setTimeout(() => {
      const user = values.username.trim()
      if (
        (user === 'admin-demo' || user === 'admin') &&
        values.password === 'admin123'
      ) {
        sessionStorage.setItem(ADMIN_SESSION_KEY, user)
        message.success('Đăng nhập thành công')
        router.push('/admin/demos')
      } else {
        message.error('Tên đăng nhập hoặc mật khẩu không chính xác.')
        setSubmitting(false)
      }
    }, 250)
  }

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-[432px]">
        <div className="mb-9">
          <BrandLogo variant="pill" className="!px-0" />
        </div>

        <h1 className="text-[28px] leading-[36px] font-medium text-[#161616] tracking-[-0.01em]">
          Đăng nhập quản trị
        </h1>
        <p className="mt-4 text-[14px] leading-[22px] text-[#58636B]">
          Dành cho quản trị viên KaizenGo Showcase.
        </p>

        <Form<LoginFormValues>
          layout="vertical"
          onFinish={handleFinish}
          requiredMark={false}
          className="!mt-11"
        >
          <Form.Item
            name="username"
            label={
              <span className="text-[14px] leading-[22px] font-medium text-[#161616]">
                Tên đăng nhập <span className="text-[#DD3333]">*</span>
              </span>
            }
            rules={[{ required: true, message: 'Vui lòng nhập tên đăng nhập' }]}
            className="!mb-6"
          >
            <Input
              placeholder="Nhập tên đăng nhập"
              className="!h-[44px] !rounded-[6px] !bg-white !border !border-[#58636B] !text-[14px] !text-[#161616] !px-3"
            />
          </Form.Item>

          <Form.Item
            name="password"
            label={
              <span className="text-[14px] leading-[22px] font-medium text-[#161616]">
                Mật khẩu <span className="text-[#DD3333]">*</span>
              </span>
            }
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
            className="!mb-9"
          >
            <Input.Password
              placeholder="Nhập mật khẩu"
              className="!h-[44px] !rounded-[6px] !bg-white !border !border-[#58636B] !text-[14px] !text-[#161616] !px-3"
            />
          </Form.Item>

          <div className="flex flex-col gap-4">
            <Button
              htmlType="submit"
              variant="primary"
              fullWidth
              loading={submitting}
              className="!h-[44px] !rounded-[6px] !text-[14px] !font-medium"
            >
              Đăng nhập
            </Button>

            <Button
              href="/"
              variant="outline"
              fullWidth
              className="!h-[44px] !rounded-[6px] !text-[14px]"
            >
              Quay về Showcase
            </Button>
          </div>
        </Form>
      </div>
    </div>
  )
}
