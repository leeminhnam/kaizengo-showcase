'use client'

import { MailOutlined, PhoneOutlined } from '@ant-design/icons'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { BrandLogo } from './BrandLogo'

export function Footer() {
  const pathname = usePathname()
  const router = useRouter()

  const handleFeaturedClick = () => {
    if (pathname === '/') {
      const el = document.getElementById('demo-tieu-bieu')
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' })
        return
      }
    }
    router.push('/#demo-tieu-bieu')
  }

  return (
    <footer id="lien-he" className="bg-[#161616] text-white border-t border-[#24282B]">
      <div className="max-w-[1120px] mx-auto px-6 lg:px-0 pt-14 md:pt-16 pb-10 md:pb-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.75fr_1.05fr_1.15fr] gap-10 lg:gap-12">
          {/* Column 1: Brand */}
          <div className="flex flex-col items-start">
            <BrandLogo variant="pill" />
            <p className="mt-6 max-w-[260px] text-[18px] leading-[27px] font-medium text-white">
              Mang lại giá trị thực cho doanh nghiệp.
            </p>
            <p className="mt-2.5 text-[14px] leading-[21px] font-normal text-[#9AA4AA]">
              Thay đổi để phát triển.
            </p>
          </div>

          {/* Column 2: Explore */}
          <div>
            <h3 className="text-[12px] leading-[16px] font-semibold uppercase tracking-[0.08em] text-[#8E989E]">
              Khám phá
            </h3>
            <ul className="mt-5 flex flex-col gap-3.5 text-[15px] leading-[22px] text-[#D8DEE0]">
              <li>
                <button
                  type="button"
                  onClick={handleFeaturedClick}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Demo tiêu biểu
                </button>
              </li>
              <li>
                <Link
                  href="/library"
                  className="text-[#D8DEE0] hover:text-white transition-colors"
                >
                  Thư viện demo
                </Link>
              </li>
              <li>
                <a
                  href="https://kaizengo.vn"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#D8DEE0] hover:text-white transition-colors"
                >
                  Về KaizenGo
                </a>
              </li>
              <li>
                <a
                  href="https://www.facebook.com"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#D8DEE0] hover:text-white transition-colors"
                >
                  Facebook
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Contact & Working Hours */}
          <div className="flex flex-col">
            <div className="lg:min-h-[112px]">
              <h3 className="text-[12px] leading-[16px] font-semibold uppercase tracking-[0.08em] text-[#8E989E]">
                Liên hệ
              </h3>
              <div className="mt-5 flex flex-col gap-3">
                <a
                  href="tel:0919150276"
                  className="inline-flex items-center gap-2.5 text-[16px] leading-[22px] font-semibold text-white hover:text-[#DD3333] transition-colors w-fit"
                >
                  <PhoneOutlined className="text-[15px] text-[#DD3333] shrink-0" />
                  <span>0919 150 276</span>
                </a>
                <a
                  href="mailto:info@kaizengo.vn"
                  className="inline-flex items-center gap-2.5 text-[15px] leading-[22px] font-normal text-[#D8DEE0] hover:text-white transition-colors w-fit"
                >
                  <MailOutlined className="text-[15px] text-[#8E989E] shrink-0" />
                  <span>info@kaizengo.vn</span>
                </a>
              </div>
            </div>

            <div className="mt-8">
              <h4 className="text-[12px] leading-[16px] font-semibold uppercase tracking-[0.08em] text-[#8E989E]">
                Giờ làm việc
              </h4>
              <div className="mt-4 flex flex-col gap-2 text-[14px] leading-[21px] text-[#D8DEE0]">
                <div className="flex items-center justify-between gap-4 max-w-[240px]">
                  <span className="text-[#9AA4AA]">Thứ 2 – Thứ 6</span>
                  <span className="font-medium text-white tabular-nums">09:00 – 19:00</span>
                </div>
                <div className="flex items-center justify-between gap-4 max-w-[240px]">
                  <span className="text-[#9AA4AA]">Thứ 7, CN</span>
                  <span className="font-medium text-white tabular-nums">10:00 – 14:00</span>
                </div>
              </div>
            </div>
          </div>

          {/* Column 4: Addresses */}
          <div className="flex flex-col">
            <div className="lg:min-h-[112px]">
              <h3 className="text-[12px] leading-[16px] font-semibold uppercase tracking-[0.08em] text-[#8E989E]">
                Trụ sở
              </h3>
              <p className="mt-5 text-[15px] leading-[24px] text-[#D8DEE0]">
                Đường Nguyễn Thế Rục,
                <br />
                P. Bồ Đề, Hà Nội.
              </p>
            </div>

            <div className="mt-8">
              <h3 className="text-[12px] leading-[16px] font-semibold uppercase tracking-[0.08em] text-[#8E989E]">
                LAB &amp; Văn phòng CN
              </h3>
              <p className="mt-4 text-[15px] leading-[24px] text-[#D8DEE0]">
                Số 9, ngách 55, ngõ 214
                <br />
                đường Nguyễn Xiển, Hà Nội.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Divider & Copyright */}
        <div className="mt-12 md:mt-14 pt-6 border-t border-[#2A2E31] flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <p className="text-[13px] leading-[20px] text-[#B8C0C4]">
            © 2026 KaizenGo. Thay đổi để phát triển.
          </p>
          <p className="text-[12px] leading-[18px] text-[#7E888E]">
            Ảnh robot trong thẻ demo: Clemenspool / CC0. Các hình đồ họa là minh họa, chưa phải
            screenshot sản phẩm.
          </p>
        </div>
      </div>
    </footer>
  )
}
