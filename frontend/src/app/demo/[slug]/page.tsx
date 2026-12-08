import type { Metadata } from 'next'
import { Navbar } from '@/components/layout/Navbar'
import { Badge, Button, Card } from '@/components/ui'
import { DEMOS } from '@/data/showcase'

interface DemoPageProps {
  params: Promise<{ slug: string }>
}

export async function generateStaticParams() {
  return DEMOS.map((demo) => ({ slug: demo.slug }))
}

export async function generateMetadata({ params }: DemoPageProps): Promise<Metadata> {
  const { slug } = await params
  const demo = DEMOS.find((item) => item.slug === slug)
  return {
    title: demo ? `${demo.libraryTitle} — KaizenGo Showcase` : 'Trải nghiệm demo — KaizenGo Showcase',
    description: demo?.description ?? 'Không gian trải nghiệm demo giải pháp KaizenGo.',
  }
}

export default async function DemoViewerPage({ params }: DemoPageProps) {
  const { slug } = await params
  const demo = DEMOS.find((item) => item.slug === slug)

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar showCta={false} containerClassName="max-w-[1392px] px-4 md:px-6" />

      <main className="flex-1 p-4 md:p-6 flex">
        <Card
          variant="subtle"
          className="w-full max-w-[1392px] mx-auto rounded-[8px] px-6 py-16 md:px-20 md:py-24 flex flex-col justify-center"
        >
          {demo && (
            <div className="mb-6 flex items-center gap-3">
              <Badge variant="white" className="text-[#C52B2B]">
                {demo.typeLabel}
              </Badge>
              <span className="text-[14px] font-medium text-[#58636B]">{demo.libraryTitle}</span>
            </div>
          )}

          <h2 className="text-[34px] leading-[40.8px] lg:text-[46px] lg:leading-[55.2px] font-medium text-[#161616] tracking-[-0.02em] max-w-[920px]">
            Không gian dành cho demo thật.
          </h2>

          <p className="mt-6 lg:mt-8 max-w-[820px] text-[18px] leading-[25.2px] lg:text-[24px] lg:leading-[36px] font-normal text-[#5C6268]">
            {demo ? (
              <>
                {demo.description}
                <br />
                Prototype chỉ mô phỏng điều hướng. Chưa nhúng website hoặc phát video thật.
              </>
            ) : (
              <>
                Prototype chỉ mô phỏng điều hướng.
                <br />
                Chưa nhúng website hoặc phát video thật.
              </>
            )}
          </p>

          <p className="mt-4 text-[14px] leading-[21px] text-[#58636B] sm:hidden">
            Khả năng dùng trên mobile còn phụ thuộc demo nguồn.
          </p>

          <div className="mt-12 lg:mt-14 flex flex-wrap gap-4">
            <Button href="/library" variant="ink" className="w-full sm:w-[270px]">
              Quay lại thư viện
            </Button>
            <Button
              href="/"
              variant="ghost"
              className="w-full sm:w-[200px] hover:bg-[#E8EDED]"
            >
              Về trang chủ
            </Button>
          </div>
        </Card>
      </main>
    </div>
  )
}
