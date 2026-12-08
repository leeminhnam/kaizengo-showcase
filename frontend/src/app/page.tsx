import Link from 'next/link'
import { Footer } from '@/components/layout/Footer'
import { Navbar } from '@/components/layout/Navbar'
import { HeroBackgroundVideo } from '@/components/showcase/HeroBackgroundVideo'
import { HomeAboutSection } from '@/components/showcase/HomeAboutSection'
import { HomeCategoryRail } from '@/components/showcase/HomeCategoryRail'
import { HomeDemoExplorer } from '@/components/showcase/HomeDemoExplorer'
import { PartnerMarquee } from '@/components/showcase/PartnerMarquee'
import { Button } from '@/components/ui'
import type { Envelope, Page } from '@/services/apiClient'
import { serverRequest } from '@/services/serverApi'
import {
  toCategory,
  toDemo,
  type PublicCategory,
  type PublicDemo,
} from '@/services/showcaseApi'
import type { Category, DemoItem } from '@/types/showcase'

export default async function HomePage() {
  let failure = ''
  let categories: Category[] = []
  let featuredDemos: DemoItem[] = []

  const [demosResult, categoriesResult] = await Promise.allSettled([
    serverRequest<Page<PublicDemo>>('/demos?page_size=4'),
    serverRequest<Envelope<PublicCategory[]>>('/categories'),
  ])

  if (categoriesResult.status === 'fulfilled') {
    categories = categoriesResult.value.data.map(toCategory)
  }

  if (demosResult.status === 'fulfilled') {
    featuredDemos = demosResult.value.data.map((value) => toDemo(value, categories))
  } else {
    failure = 'Không thể tải demo lúc này. Vui lòng thử lại sau.'
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar categories={categories} />

      <main className="flex-1">
        {/* Hero Section - preserves video background and progressive blur overlays */}
        <section className="relative min-h-[calc(100svh-72px)] lg:min-h-[calc(100svh-84px)] flex flex-col justify-between overflow-hidden bg-[#161616]">
          <HeroBackgroundVideo />
          <div
            className="absolute inset-0 bg-[#161616]/50 lg:bg-[#161616]/35 pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 hero-progressive-blur-soft bg-[#161616]/25 pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 hero-progressive-blur-strong bg-[#161616]/60 pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-10 max-w-[1120px] w-full mx-auto px-6 lg:px-0 pt-[84px] lg:pt-[124px]">
            <h1 className="max-w-[920px] text-[42px] leading-[48.72px] lg:text-[64px] lg:leading-[72.96px] font-medium text-white tracking-[-0.02em]">
              Giải pháp số cho
              <br />
              sản xuất thông minh.
            </h1>

            <p className="mt-8 lg:mt-[42px] max-w-[680px] text-[18px] leading-[27.9px] lg:text-[21px] lg:leading-[31.5px] font-normal text-white">
              Trải nghiệm MESGO, ERPGO và các giải pháp
              <br className="hidden lg:inline" /> công nghiệp của KaizenGo, theo cách của bạn.
            </p>

            <div className="mt-12 lg:mt-[56px] flex flex-wrap items-center gap-4">
              <Button
                href="/library"
                variant="primary"
                className="!rounded-full !h-[54px] !px-8 min-w-[210px] !text-[15px]"
              >
                Khám phá demo
              </Button>
              <a
                href="#demo-tieu-bieu"
                className="inline-flex items-center justify-center h-[54px] px-8 rounded-full border border-white/45 bg-white/10 hover:bg-white/20 backdrop-blur-md text-[15px] font-semibold text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Xem demo tiêu biểu
              </a>
            </div>
          </div>

          <div className="relative z-10 max-w-[1120px] w-full mx-auto px-6 lg:px-0 pt-12 pb-8 lg:pt-14 lg:pb-10">
            <PartnerMarquee />
          </div>
        </section>

        {/* Featured Demos - Immersive Demo Explorer (V1) */}
        <section
          id="demo-tieu-bieu"
          className="bg-white py-[72px] lg:py-[112px] scroll-mt-24"
        >
          <div className="max-w-[1120px] mx-auto px-6 lg:px-0">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
              <div>
                <h2 className="text-[34px] leading-[40.8px] lg:text-[42px] lg:leading-[48.72px] font-medium text-[#161616] tracking-[-0.02em]">
                  Trải nghiệm các demo tiêu biểu.
                </h2>
                <p className="mt-3 max-w-[620px] text-[17px] leading-[26px] text-[#58636B]">
                  Chọn một demo để xem mô tả nhanh hoặc mở trực tiếp phiên bản trải nghiệm.
                </p>
              </div>

              <Link
                href="/library"
                className="text-[15px] leading-[20px] font-semibold text-[#C52B2B] hover:text-[#DD3333] transition-colors shrink-0"
              >
                Xem toàn bộ thư viện
              </Link>
            </div>

            <div className="mt-10 lg:mt-12">
              <HomeDemoExplorer demos={featuredDemos} failure={failure} />
            </div>

            <p className="mt-6 text-[13px] leading-[18.2px] text-[#58636B]">
              Danh sách được cập nhật theo nội dung do quản trị viên công khai.
            </p>
          </div>
        </section>

        {/* Explore by Category - Horizontal Scroll Rail (2A) */}
        <HomeCategoryRail categories={categories} />

        {/* About KaizenGo + 8 Core Values */}
        <HomeAboutSection />
      </main>

      <Footer />
    </div>
  )
}
