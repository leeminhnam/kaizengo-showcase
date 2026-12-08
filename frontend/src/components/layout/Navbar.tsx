'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button, Modal } from '@/components/ui'
import { BrandLogo } from './BrandLogo'

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const pathname = usePathname()
  const router = useRouter()

  const handleSectionLink = (sectionId: string) => {
    setMenuOpen(false)
    if (pathname === '/') {
      const el = document.getElementById(sectionId)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' })
        return
      }
    }
    router.push(`/#${sectionId}`)
  }

  return (
    <>
      <header className="fixed top-4 md:top-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-32px)] max-w-[1120px]">
        <nav
          aria-label="Điều hướng chính"
          className="h-[68px] md:h-[72px] bg-[#262A2D] rounded-[10px] px-2 md:px-3 flex items-center justify-between shadow-[0_8px_30px_rgba(0,0,0,0.22)]"
        >
          <BrandLogo variant="pill" onClick={() => setMenuOpen(false)} />

          {/* Desktop links */}
          <div className="hidden lg:flex items-center gap-9 ml-auto mr-8">
            <button
              type="button"
              onClick={() => handleSectionLink('demo-tieu-bieu')}
              className="text-[15px] leading-[18px] font-medium text-white hover:text-[#D2D8DA] transition-colors cursor-pointer"
            >
              Demo tiêu biểu
            </button>
            <Link
              href="/library"
              className="text-[15px] leading-[18px] font-medium text-white hover:text-[#D2D8DA] transition-colors"
            >
              Thư viện
            </Link>
            <button
              type="button"
              onClick={() => handleSectionLink('lien-he')}
              className="text-[15px] leading-[18px] font-medium text-white hover:text-[#D2D8DA] transition-colors cursor-pointer"
            >
              Liên hệ
            </button>
          </div>

          <div className="hidden lg:block">
            <Button href="/library" variant="primary" className="w-[144px] h-[54px]">
              Xem demo
            </Button>
          </div>

          {/* Mobile hamburger button */}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Mở menu"
            aria-expanded={menuOpen}
            className="lg:hidden inline-flex items-center justify-center w-[52px] h-[44px] rounded-[6px] bg-[#262A2D] hover:bg-[#32373B] transition-colors cursor-pointer mr-1"
          >
            <img src="/assets/icon-menu.svg" alt="" className="w-[52px] h-[44px]" />
          </button>
        </nav>
      </header>

      {/* Mobile full-screen menu overlay */}
      <Modal
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        ariaLabel="Menu điều hướng di động"
        variant="fullscreen"
        className="px-6 py-6"
      >
        <div>
          <div className="flex items-center justify-between">
            <BrandLogo variant="plain" onClick={() => setMenuOpen(false)} />
            <Button
              variant="secondary"
              onClick={() => setMenuOpen(false)}
              className="w-[146px]"
            >
              Đóng menu
            </Button>
          </div>

          <div className="mt-20">
            <h2 className="text-[42px] leading-[58.8px] font-medium text-[#161616]">Khám phá</h2>

            <Button
              href="/library"
              variant="primary"
              fullWidth
              onClick={() => setMenuOpen(false)}
              className="mt-7"
            >
              Khám phá demo
            </Button>

            <div className="mt-8 flex flex-col gap-4 border-t border-[#E8EDED] pt-6">
              <button
                type="button"
                onClick={() => handleSectionLink('demo-tieu-bieu')}
                className="text-left text-[18px] leading-[26px] font-medium text-[#262A2D] hover:text-[#DD3333] transition-colors cursor-pointer"
              >
                Demo tiêu biểu
              </button>
              <Link
                href="/library"
                onClick={() => setMenuOpen(false)}
                className="text-[18px] leading-[26px] font-medium text-[#262A2D] hover:text-[#DD3333] transition-colors"
              >
                Thư viện demo
              </Link>
              <button
                type="button"
                onClick={() => handleSectionLink('lien-he')}
                className="text-left text-[18px] leading-[26px] font-medium text-[#262A2D] hover:text-[#DD3333] transition-colors cursor-pointer"
              >
                Liên hệ
              </button>
            </div>

            <p className="mt-8 text-[20px] leading-[28px] font-normal text-[#5C6268]">
              MESGO / ERPGO / IoT
            </p>
          </div>
        </div>

        <div className="pt-12 pb-4">
          <p className="text-[20px] leading-[28px] font-medium text-[#161616]">
            KaizenGo
            <br />
            Thay đổi để phát triển
          </p>
        </div>
      </Modal>
    </>
  )
}
