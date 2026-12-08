import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import type { ReactNode } from 'react'
import { AntdProvider } from '@/components/providers/AntdProvider'
import './globals.css'

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'KaizenGo Showcase - Giải pháp số cho sản xuất thông minh',
  description:
    'Trải nghiệm MESGO, ERPGO và các giải pháp công nghiệp, quản trị doanh nghiệp và IoT/IIoT của KaizenGo theo từng nghiệp vụ.',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={inter.variable}>
      <body className="bg-white text-[#262A2D] antialiased font-sans">
        <AntdProvider>{children}</AntdProvider>
      </body>
    </html>
  )
}
