import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Footer } from '@/components/layout/Footer'
import { Navbar } from '@/components/layout/Navbar'
import { VideoPlayer } from '@/components/showcase/VideoPlayer'
import { Button } from '@/components/ui'
import { ApiError, type Envelope } from '@/services/apiClient'
import { serverRequest } from '@/services/serverApi'
import { toCategory, type PublicCategory, type PublicDemo } from '@/services/showcaseApi'

interface VideoPageProps {
  params: Promise<{ slug: string }>
}

export const dynamic = 'force-dynamic'

async function getVideoDemo(slug: string) {
  try {
    const demo = (
      await serverRequest<Envelope<PublicDemo>>(`/demos/${encodeURIComponent(slug)}`)
    ).data
    if (demo.type !== 'video') notFound()
    return demo
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound()
    throw error
  }
}

export async function generateMetadata({ params }: VideoPageProps): Promise<Metadata> {
  const demo = await getVideoDemo((await params).slug)
  return {
    title: `${demo.name} - KaizenGo Showcase`,
    description: demo.description,
  }
}

export default async function VideoDemoPage({ params }: VideoPageProps) {
  const { slug } = await params
  const [demo, categoriesResult] = await Promise.all([
    getVideoDemo(slug),
    serverRequest<Envelope<PublicCategory[]>>('/categories').catch(() => null),
  ])

  const categories = (categoriesResult?.data ?? []).map(toCategory)
  const category = categories.find((item) => item.id === demo.category_id)
  const metaLine = category ? `Video - ${category.name}` : 'Video'

  return (
    <div className="min-h-screen flex flex-col bg-[#F0F3F3]">
      <Navbar showCta={false} categories={categories} />

      <main className="flex-1 max-w-[1120px] w-full mx-auto px-6 lg:px-0 py-8 lg:py-12">
        {/* Top back navigation bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <Link
            href="/library"
            className="inline-flex items-center gap-2 h-[40px] px-4 rounded-full bg-white border border-[#D9DEDF] hover:border-[#161616] text-[14px] font-medium text-[#161616] transition-colors"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10 3.5 5.5 8 10 12.5" />
            </svg>
            <span>Quay lại thư viện</span>
          </Link>

          {category && (
            <Link
              href={`/library?category=${encodeURIComponent(category.slug)}`}
              className="text-[14px] leading-[20px] font-medium text-[#58636B] hover:text-[#DD3333] transition-colors"
            >
              {metaLine}
            </Link>
          )}
        </div>

        {/* Video Stage */}
        {demo.source_url ? (
          <VideoPlayer
            src={demo.source_url}
            poster={demo.thumbnail_url ?? undefined}
            title={demo.name}
          />
        ) : (
          <div
            role="status"
            className="w-full aspect-video rounded-[24px] lg:rounded-[28px] bg-[#161616] text-[#D2D8DA] flex items-center justify-center px-6 text-center text-[16px]"
          >
            Video chưa sẵn sàng.
          </div>
        )}

        {/* Video Details Card */}
        <section className="mt-6 rounded-[28px] bg-white border border-[#E8EDED] p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-8">
            <div className="max-w-[700px]">
              <p className="text-[13px] leading-[18px] font-semibold text-[#C52B2B]">
                {metaLine}
              </p>
              <h1 className="mt-2.5 text-[28px] leading-[36px] sm:text-[36px] sm:leading-[44px] font-medium text-[#161616] tracking-[-0.02em]">
                {demo.name}
              </h1>
              {demo.description && (
                <p className="mt-4 text-[16px] leading-[26px] text-[#58636B]">
                  {demo.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
              <Button
                href="/library"
                variant="primary"
                className="!rounded-full !h-[46px] !px-6 !text-[14px]"
              >
                Khám phá thêm demo
              </Button>
              <Link
                href="/"
                className="inline-flex items-center justify-center h-[44px] px-6 rounded-full border border-[#D9DEDF] bg-white hover:border-[#161616] text-[14px] font-medium text-[#161616] transition-colors"
              >
                Về trang chủ
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
