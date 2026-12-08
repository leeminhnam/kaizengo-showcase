'use client'

import { Button } from '@/components/ui'
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="max-w-[1120px] mx-auto p-8"><h1 className="text-2xl">Không thể tải dữ liệu</h1><p className="my-4">Máy chủ tạm thời không khả dụng. Không có dữ liệu minh họa thay thế.</p><Button onClick={reset}>Thử lại</Button></main>
}
