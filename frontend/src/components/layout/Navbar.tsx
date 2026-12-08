'use client'

import { MenuOutlined } from '@ant-design/icons'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { Button, Modal } from '@/components/ui'
import { apiRequest, type Envelope } from '@/services/apiClient'
import { toCategory, type PublicCategory } from '@/services/showcaseApi'
import type { Category } from '@/types/showcase'
import { BrandLogo } from './BrandLogo'

const FLYOUT_CLOSE_DELAY_MS = 120

interface NavbarProps {
  showCta?: boolean
  containerClassName?: string
  categories?: Category[]
}

function flyoutDelay(groupIndex: number, itemIndex: number): CSSProperties {
  return {
    '--flyout-delay': `${(groupIndex + 1) * 80 + itemIndex * 20}ms`,
  } as CSSProperties
}

export function Navbar({
  showCta = true,
  containerClassName = 'max-w-[1120px] px-6 lg:px-0',
  categories: providedCategories,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [megaOpen, setMegaOpen] = useState(false)
  const [hoveredRootId, setHoveredRootId] = useState<number | null>(null)
  const [fetchedCategories, setFetchedCategories] = useState<Category[]>([])
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const pathname = usePathname()
  const router = useRouter()

  const isLibraryOrDemo =
    pathname === '/library' || pathname.startsWith('/video/') || pathname.startsWith('/demo/')
  const shouldShowCta = showCta && !isLibraryOrDemo

  // Reuse caller-provided categories when available; fetch once only if omitted.
  useEffect(() => {
    if (providedCategories !== undefined) return
    const controller = new AbortController()
    apiRequest<Envelope<PublicCategory[]>>('/categories', { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) {
          setFetchedCategories(res.data.map(toCategory))
        }
      })
      .catch(() => {})
    return () => controller.abort()
  }, [providedCategories])

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }

  const openMegaMenu = () => {
    clearCloseTimer()
    setMegaOpen(true)
  }

  const closeMegaMenuNow = () => {
    clearCloseTimer()
    setMegaOpen(false)
  }

  const scheduleCloseMegaMenu = () => {
    clearCloseTimer()
    closeTimerRef.current = setTimeout(() => {
      setMegaOpen(false)
    }, FLYOUT_CLOSE_DELAY_MS)
  }

  useEffect(() => {
    closeMegaMenuNow()
  }, [pathname])

  useEffect(() => {
    if (!megaOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMegaMenuNow()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [megaOpen])

  useEffect(() => () => clearCloseTimer(), [])

  const categories = providedCategories ?? fetchedCategories
  const rootCategories = [...categories]
    .filter((category) => category.parentId === null)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)

  const childCategories = [...categories]
    .filter((category) => category.parentId !== null)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)

  const activeRootId = hoveredRootId ?? rootCategories[0]?.id ?? null

  const handleSectionLink = (sectionId: string) => {
    setMenuOpen(false)
    closeMegaMenuNow()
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
      <header
        className={`sticky top-0 z-50 w-full transition-colors duration-200 ${
          megaOpen
            ? 'bg-white border-b border-transparent'
            : 'bg-white/95 backdrop-blur-[16px] border-b border-[#E8EDED]'
        }`}
      >
        <nav
          aria-label="Điều hướng chính"
          className={`w-full mx-auto h-[72px] md:h-[88px] flex items-center justify-between ${containerClassName}`}
        >
          <BrandLogo
            variant="pill"
            className="!px-0"
            onClick={() => {
              setMenuOpen(false)
              closeMegaMenuNow()
            }}
          />

          {/* Desktop links */}
          <div
            className={`hidden lg:flex items-center gap-10 ml-auto h-full ${
              shouldShowCta ? 'mr-10' : ''
            }`}
          >
            {/* Hover trigger opens Apple-style category flyout; click navigates to /library */}
            <div
              className="relative h-full flex items-center"
              onMouseEnter={openMegaMenu}
              onMouseLeave={scheduleCloseMegaMenu}
            >
              <Link
                href="/library"
                onFocus={openMegaMenu}
                onClick={closeMegaMenuNow}
                aria-expanded={megaOpen}
                aria-haspopup="true"
                className={`relative py-2 text-[15px] leading-[18px] transition-colors ${
                  megaOpen || isLibraryOrDemo
                    ? 'font-semibold text-[#DD3333]'
                    : 'font-medium text-[#161616] hover:text-[#DD3333]'
                }`}
              >
                Khám phá demo
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#DD3333] transition-opacity duration-200 ${
                    megaOpen || isLibraryOrDemo ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </Link>
            </div>

            <button
              type="button"
              onMouseEnter={closeMegaMenuNow}
              onClick={() => handleSectionLink('ve-kaizengo')}
              className="text-[15px] leading-[18px] font-medium text-[#161616] hover:text-[#DD3333] transition-colors cursor-pointer"
            >
              Về KaizenGo
            </button>
            <button
              type="button"
              onMouseEnter={closeMegaMenuNow}
              onClick={() => handleSectionLink('lien-he')}
              className="text-[15px] leading-[18px] font-medium text-[#161616] hover:text-[#DD3333] transition-colors cursor-pointer"
            >
              Liên hệ
            </button>
          </div>

          {shouldShowCta && (
            <div className="hidden lg:block" onMouseEnter={closeMegaMenuNow}>
              <Button
                href="/library"
                variant="primary"
                onClick={closeMegaMenuNow}
                className="min-w-[144px] !h-[48px] !px-7 !rounded-full !text-[15px]"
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
            className="lg:hidden inline-flex items-center justify-center w-[44px] h-[44px] rounded-full border border-[#D9DEDF] bg-white hover:bg-[#F3F4F4] text-[#161616] text-[18px] transition-colors cursor-pointer"
          >
            <MenuOutlined />
          </button>
        </nav>

        {/* Apple-style Full-Width Category Mega-Menu Flyout (Desktop) */}
        <div
          data-open={megaOpen}
          onMouseEnter={openMegaMenu}
          onMouseLeave={scheduleCloseMegaMenu}
          aria-label="Danh mục khám phá demo"
          aria-hidden={!megaOpen}
          className="apple-nav-flyout hidden lg:grid absolute left-0 right-0 top-full z-50 bg-white border-b border-[#E8EDED]"
        >
          <div>
            <div className={`w-full mx-auto pt-7 pb-11 ${containerClassName}`}>
              <div
                className={`grid gap-10 items-start ${
                  childCategories.length > 0
                    ? 'grid-cols-[276px_1fr_240px_216px]'
                    : 'grid-cols-[320px_1fr_216px]'
                }`}
              >
                {/* Column 1: Elevated Root Categories (Apple 24px SemiBold) */}
                <div>
                  <p
                    style={flyoutDelay(0, 0)}
                    className="apple-flyout-item text-[12px] leading-[16px] font-medium text-[#58636B]"
                  >
                    Khám phá theo nghiệp vụ
                  </p>
                  <ul className="mt-4 flex flex-col gap-3">
                    <li style={flyoutDelay(0, 1)} className="apple-flyout-item">
                      <Link
                        href="/library"
                        tabIndex={megaOpen ? 0 : -1}
                        onMouseEnter={() => setHoveredRootId(null)}
                        onClick={closeMegaMenuNow}
                        className="block text-[24px] leading-[30px] font-semibold tracking-[-0.015em] text-[#161616] hover:text-[#DD3333] transition-colors"
                      >
                        Tất cả demo
                      </Link>
                    </li>
                    {rootCategories.map((root, idx) => {
                      const isHighlighted = hoveredRootId === root.id
                      return (
                        <li
                          key={root.id}
                          style={flyoutDelay(0, idx + 2)}
                          className="apple-flyout-item"
                        >
                          <Link
                            href={`/library?category=${encodeURIComponent(root.slug)}`}
                            tabIndex={megaOpen ? 0 : -1}
                            onMouseEnter={() => setHoveredRootId(root.id)}
                            onClick={closeMegaMenuNow}
                            className={`block text-[24px] leading-[30px] font-semibold tracking-[-0.015em] transition-colors ${
                              isHighlighted
                                ? 'text-[#DD3333]'
                                : 'text-[#161616] hover:text-[#DD3333]'
                            }`}
                          >
                            {root.name}
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </div>

                {/* Column 2: Level-2 Child Categories (only shown when sub-categories exist) */}
                {childCategories.length > 0 && (
                  <div className="border-l border-[#E8EDED] pl-10">
                    <p
                      style={flyoutDelay(1, 0)}
                      className="apple-flyout-item text-[12px] leading-[16px] font-medium text-[#58636B]"
                    >
                      Phân hệ chi tiết
                    </p>
                    <ul className="mt-4 flex flex-col gap-2.5">
                      {childCategories.map((child, idx) => {
                        const isRelated = activeRootId !== null && child.parentId === activeRootId
                        return (
                          <li
                            key={child.id}
                            style={flyoutDelay(1, idx + 1)}
                            className="apple-flyout-item"
                          >
                            <Link
                              href={`/library?category=${encodeURIComponent(child.slug)}`}
                              tabIndex={megaOpen ? 0 : -1}
                              onClick={closeMegaMenuNow}
                              className={`block text-[15px] leading-[22px] font-medium transition-colors ${
                                isRelated
                                  ? 'text-[#161616] hover:text-[#DD3333]'
                                  : 'text-[#58636B] hover:text-[#DD3333]'
                              }`}
                            >
                              {child.name}
                            </Link>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}

                {/* Column 3: Quick Format Filters */}
                <div className={childCategories.length === 0 ? 'border-l border-[#E8EDED] pl-10' : ''}>
                  <p
                    style={flyoutDelay(2, 0)}
                    className="apple-flyout-item text-[12px] leading-[16px] font-medium text-[#58636B]"
                  >
                    Lọc nhanh trong thư viện
                  </p>
                  <ul className="mt-4 flex flex-col gap-2.5">
                    <li style={flyoutDelay(2, 1)} className="apple-flyout-item">
                      <Link
                        href="/library?type=web"
                        tabIndex={megaOpen ? 0 : -1}
                        onClick={closeMegaMenuNow}
                        className="block text-[15px] leading-[22px] font-medium text-[#262A2D] hover:text-[#DD3333] transition-colors"
                      >
                        Demo Website tương tác
                      </Link>
                    </li>
                    <li style={flyoutDelay(2, 2)} className="apple-flyout-item">
                      <Link
                        href="/library?type=video"
                        tabIndex={megaOpen ? 0 : -1}
                        onClick={closeMegaMenuNow}
                        className="block text-[15px] leading-[22px] font-medium text-[#262A2D] hover:text-[#DD3333] transition-colors"
                      >
                        Video giải pháp
                      </Link>
                    </li>
                    <li style={flyoutDelay(2, 3)} className="apple-flyout-item">
                      <button
                        type="button"
                        tabIndex={megaOpen ? 0 : -1}
                        onClick={() => handleSectionLink('demo-tieu-bieu')}
                        className="text-left text-[15px] leading-[22px] font-medium text-[#262A2D] hover:text-[#DD3333] transition-colors cursor-pointer"
                      >
                        Demo tiêu biểu
                      </button>
                    </li>
                  </ul>
                </div>

                {/* Column 4: Library Shortcut Box */}
                <div
                  style={flyoutDelay(2, 2)}
                  className="apple-flyout-item rounded-[20px] bg-[#F0F3F3] p-5"
                >
                  <p className="text-[14px] leading-[20px] font-semibold text-[#161616]">
                    Thư viện đầy đủ
                  </p>
                  <p className="mt-1.5 text-[13px] leading-[19px] text-[#58636B]">
                    Bấm trực tiếp vào &ldquo;Khám phá demo&rdquo; để mở toàn bộ thư viện.
                  </p>
                  <Link
                    href="/library"
                    tabIndex={megaOpen ? 0 : -1}
                    onClick={closeMegaMenuNow}
                    className="mt-4 inline-flex items-center justify-center h-[34px] px-4 rounded-full bg-[#161616] hover:bg-[#262A2D] text-[12px] font-semibold text-white transition-colors"
                  >
                    Mở thư viện
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Apple-style Full-Page Blurred Curtain beneath Header & Flyout */}
      <div
        data-open={megaOpen}
        onClick={closeMegaMenuNow}
        aria-hidden="true"
        className="apple-nav-curtain hidden lg:block fixed inset-0 top-[88px] z-40"
      />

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
              className="w-[146px] !rounded-full"
            >
              Đóng menu
            </Button>
          </div>

          <div className="mt-14">
            <h2 className="text-[36px] leading-[46px] font-medium text-[#161616]">Khám phá</h2>

            <Button
              href="/library"
              variant="primary"
              fullWidth
              onClick={() => setMenuOpen(false)}
              className="mt-6 !rounded-full"
            >
              Khám phá demo
            </Button>

            {rootCategories.length > 0 && (
              <div className="mt-7">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#58636B]">
                  Theo nghiệp vụ
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {rootCategories.map((root) => (
                    <Link
                      key={root.id}
                      href={`/library?category=${encodeURIComponent(root.slug)}`}
                      onClick={() => setMenuOpen(false)}
                      className="inline-flex items-center h-[38px] px-4 rounded-full bg-[#F0F3F3] text-[14px] font-medium text-[#161616] hover:text-[#DD3333] transition-colors"
                    >
                      {root.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-8 flex flex-col gap-4 border-t border-[#E8EDED] pt-6">
              <Link
                href="/library"
                onClick={() => setMenuOpen(false)}
                className="text-[18px] leading-[26px] font-medium text-[#262A2D] hover:text-[#DD3333] transition-colors"
              >
                Thư viện demo
              </Link>
              <button
                type="button"
                onClick={() => handleSectionLink('ve-kaizengo')}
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

            <p className="mt-8 text-[18px] leading-[26px] font-normal text-[#5C6268]">
              MESGO - ERPGO - IoT
            </p>
          </div>
        </div>

        <div className="pt-10 pb-4">
          <p className="text-[18px] leading-[26px] font-medium text-[#161616]">
            KaizenGo
            <br />
            Thay đổi để phát triển
          </p>
        </div>
      </Modal>
    </>
  )
}
