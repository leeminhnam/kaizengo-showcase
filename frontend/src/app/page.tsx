import Link from 'next/link'
import { Footer } from '@/components/layout/Footer'
import { Navbar } from '@/components/layout/Navbar'
import { DemoPreviewVisual } from '@/components/showcase/DemoPreviewVisual'
import { PartnerMarquee } from '@/components/showcase/PartnerMarquee'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui'
import { DEMOS } from '@/data/showcase'

export default function HomePage() {
  const featuredDemos = DEMOS.filter((demo) => demo.featured && demo.isActive)

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative min-h-[850px] lg:min-h-[980px] flex flex-col justify-between overflow-hidden bg-[#161616]">
          <img
            src="/assets/hero-bg.png"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0 bg-[#161616]/70 lg:bg-[#161616]/66"
            aria-hidden="true"
          />

          <div className="relative z-10 max-w-[1120px] w-full mx-auto px-6 lg:px-0 pt-[220px] lg:pt-[262px]">
            <h1 className="max-w-[920px] text-[42px] leading-[48.72px] lg:text-[64px] lg:leading-[72.96px] font-medium text-white tracking-[-0.02em]">
              Giải pháp số cho
              <br />
              sản xuất thông minh.
            </h1>

            <p className="mt-8 lg:mt-[42px] max-w-[680px] text-[18px] leading-[27.9px] lg:text-[21px] lg:leading-[31.5px] font-normal text-white">
              Trải nghiệm MESGO, ERPGO và các giải pháp
              <br className="hidden lg:inline" /> công nghiệp của KaizenGo, theo cách của bạn.
            </p>

            <div className="mt-14 lg:mt-[62px]">
              <Button href="/library" variant="primary" className="w-[256px] lg:w-[254px]">
                Khám phá demo
              </Button>
            </div>
          </div>

          <div className="relative z-10 max-w-[1120px] w-full mx-auto px-6 lg:px-0 pt-20 pb-11 lg:pb-[76px]">
            <PartnerMarquee />
          </div>
        </section>

        {/* Featured Demos Section */}
        <section
          id="demo-tieu-bieu"
          className="bg-[#F0F3F3] py-[66px] lg:py-[116px] scroll-mt-24"
        >
          <div className="max-w-[1120px] mx-auto px-6 lg:px-0">
            <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-12 lg:gap-12 items-start">
              <div className="lg:sticky lg:top-[120px]">
                <h2 className="text-[34px] leading-[40.8px] lg:text-[42px] lg:leading-[48.72px] font-medium text-[#262A2D] tracking-[-0.02em]">
                  <span className="lg:hidden">
                    Trải nghiệm
                    <br />
                    các demo tiêu biểu.
                  </span>
                  <span className="hidden lg:inline">
                    Trải nghiệm
                    <br />
                    các demo
                    <br />
                    tiêu biểu.
                  </span>
                </h2>

                <p className="mt-6 lg:mt-9 max-w-[342px] lg:max-w-[272px] text-[18px] leading-[27px] lg:leading-[27.9px] font-normal text-[#58636B]">
                  Từ sản xuất đến quản trị doanh nghiệp. Tìm trải nghiệm phù hợp với nhu cầu của
                  bạn.
                </p>

                <div className="mt-10 lg:mt-[90px]">
                  <Button href="/library" variant="dark" className="w-[256px] lg:w-[254px]">
                    Xem tất cả demo
                  </Button>
                </div>
              </div>

              <div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {featuredDemos.map((demo) => (
                    <Link
                      key={demo.id}
                      href={`/demo/${demo.slug}`}
                      className="group block rounded-[16px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DD3333]"
                    >
                      <Card
                        variant="default"
                        interactive
                        className="p-[22px] pt-[30px] pb-[28px] flex flex-col justify-between min-h-[460px] md:min-h-[520px]"
                      >
                        <CardHeader className="px-1.5">
                          <CardTitle className="text-[27px] leading-[31.86px] md:text-[30px] md:leading-[35.4px]">
                            {demo.name}
                          </CardTitle>
                          <CardDescription className="mt-5 md:mt-[22px] min-h-[51px]">
                            {demo.description}
                          </CardDescription>
                        </CardHeader>

                        <CardContent className="mt-6 md:mt-7">
                          <DemoPreviewVisual variant={demo.visualVariant} />
                        </CardContent>

                        <CardFooter className="mt-6 md:mt-7 px-1.5 flex items-center justify-between">
                          <span className="text-[15px] leading-[18px] font-semibold text-[#262A2D] group-hover:text-[#DD3333] transition-colors">
                            {demo.actionLabel}
                          </span>
                          <span
                            aria-hidden="true"
                            className="text-[16px] text-[#58636B] group-hover:text-[#DD3333] group-hover:translate-x-1 transition-all"
                          >
                            →
                          </span>
                        </CardFooter>
                      </Card>
                    </Link>
                  ))}
                </div>

                <p className="mt-10 lg:mt-14 text-[12px] leading-[16.8px] lg:text-[13px] lg:leading-[18.2px] font-normal text-[#58636B]">
                  Tên demo và hình xem trước minh họa bố cục. Nội dung thật sẽ được xác nhận khi
                  tích hợp.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Invitation CTA Section */}
        <section className="bg-white py-[65px] lg:py-[112px]">
          <div className="max-w-[1120px] mx-auto px-6 lg:px-0 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-12">
            <h2 className="text-[34px] leading-[40.8px] lg:text-[48px] lg:leading-[55.2px] font-medium text-[#262A2D] tracking-[-0.02em]">
              Bắt đầu từ một
              <br />
              trải nghiệm thực tế.
            </h2>

            <Button
              href="/library"
              variant="primary"
              className="w-[280px] lg:w-[252px] shrink-0"
            >
              Khám phá thư viện
            </Button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
