import type { Metadata } from 'next'
import { Suspense } from 'react'
import { LibraryClient } from '@/components/showcase/LibraryClient'

export const metadata: Metadata = {
  title: 'Thư viện demo - KaizenGo Showcase',
  description: 'Chọn nghiệp vụ và khám phá các demo MESGO, ERPGO, Quản lý kho và video giải pháp của KaizenGo.',
}

export default function LibraryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <LibraryClient />
    </Suspense>
  )
}
