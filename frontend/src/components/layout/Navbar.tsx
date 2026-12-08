'use client'

import { MenuOutlined } from '@ant-design/icons'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button, Modal } from '@/components/ui'
import { BrandLogo } from './BrandLogo'

interface NavbarProps {
  showCta?: boolean
  containerClassName?: string
}

export function Navbar({ showCta = true, containerClassName = 'max-w-[1120px] px-6 lg:px-0' }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const pathname = usePathname()
  const router = useRouter()

  const isLibraryOrDemo = pathname === '/library' || pathname.startsWith('/demo/')
  const shouldShowCta = showCta && !isLibraryOrDemo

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
      <header className="sticky top-0 z-50 w-full bg-white border-b border-[#E8EDED]">
        <nav
          aria-label="Điều hướng chính"
          className={`w-full mx-auto h-[72px] md:h-[84px] flex items-center justify-between ${containerClassName}`}
        >
          <BrandLogo variant="pill" className="!px-0" onClick={() => setMenuOpen(false)} />

          {/* Desktop links */}
          <div
            className={`hidden lg:flex items-center gap-10 ml-auto ${
              shouldShowCta ? 'mr-10' : ''
            }`}
          >
            <Link
              href="/library"
              className={`text-[15px] leading-[18px] font-medium transition-colors ${
                isLibraryOrDemo
                  ? 'text-[#DD3333]'
                  : 'text-[#161616] hover:text-[#DD3333]'
              }`}
            >
              Khám phá demo
            </Link>
            <button
              type="button"
              onClick={() => handleSectionLink('demo-tieu-bieu')}
              className="text-[15px] leading-[18px] font-medium text-[#161616] hover:text-[#DD3333] transition-colors cursor-pointer"
            >
              Về KaizenGo
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink('lien-he')}
              className="text-[15px] leading-[18px] font-medium text-[#161616] hover:text-[#DD3333] transition-colors cursor-pointer"
            >
              Liên hệ
            </button>
          </div>

          {shouldShowCta && (
            <div className="hidden lg:block">
              <Button
                href="/library"
                variant="primary"
                className="w-[148px] !h-[52px] !rounded-[8px]"
              >
                Xem demo
              </Button>
            </div>
          )}

          {/* Mobile hamburger button */}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Mở menu"
            aria-expanded={menuOpen}
            className="lg:hidden inline-flex items-center justify-center w-[44px] h-[44px] rounded-[8px] border border-[#D9DEDF] bg-white hover:bg-[#F3F4F4] text-[#161616] text-[18px] transition-colors cursor-pointer"
          >
            <MenuOutlined />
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
              <Link
                href="/library"
                onClick={() => setMenuOpen(false)}
                className="text-[18px] leading-[26px] font-medium text-[#262A2D] hover:text-[#DD3333] transition-colors"
              >
                Khám phá demo
              </Link>
              <button
                type="button"
                onClick={() => handleSectionLink('demo-tieu-bieu')}
                className="text-left text-[18px] leading-[26px] font-medium text-[#262A2D] hover:text-[#DD3333] transition-colors cursor-pointer"
              >
                Về KaizenGo
              </button>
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
