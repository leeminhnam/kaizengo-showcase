'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { Category } from '@/types/showcase'

interface HomeCategoryRailProps {
  categories: Category[]
}

export function HomeCategoryRail({ categories }: HomeCategoryRailProps) {
  const railRef = useRef<HTMLDivElement | null>(null)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)

  const roots = [...categories]
    .filter((category) => category.parentId === null)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)

  const childrenByParent = new Map<number, Category[]>()
  for (const category of categories) {
    if (category.parentId === null) continue
    const list = childrenByParent.get(category.parentId) ?? []
    list.push(category)
    childrenByParent.set(category.parentId, list)
  }
  for (const list of childrenByParent.values()) {
    list.sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
  }

  const updateScrollButtons = () => {
    const el = railRef.current
    if (!el) return
    setCanPrev(el.scrollLeft > 8)
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8)
  }

  useEffect(() => {
    updateScrollButtons()
    window.addEventListener('resize', updateScrollButtons)
    return () => window.removeEventListener('resize', updateScrollButtons)
  }, [roots.length])

  if (roots.length === 0) return null

  const scrollRail = (direction: -1 | 1) => {
    const el = railRef.current
    if (!el) return
    const step = Math.min(400, Math.round(el.clientWidth * 0.8))
    el.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  return (
    <section
      id="nghiep-vu"
      className="bg-[#F0F3F3] py-[72px] lg:py-[112px] scroll-mt-24 overflow-x-clip"
    >
      <div className="max-w-[1120px] mx-auto px-6 lg:px-0 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h2 className="text-[34px] leading-[40.8px] lg:text-[42px] lg:leading-[48.72px] font-medium text-[#161616] tracking-[-0.02em]">
            Khám phá theo nghiệp vụ
          </h2>
          <p className="mt-3 text-[17px] leading-[26px] text-[#58636B]">
            Chọn phân hệ bạn quan tâm để lọc nhanh trong thư viện.
          </p>
        </div>

        <Link
          href="/library"
          className="text-[15px] leading-[20px] font-semibold text-[#C52B2B] hover:text-[#DD3333] transition-colors shrink-0"
        >
          Xem toàn bộ thư viện
        </Link>
      </div>

      {/* Horizontal scroll rail aligned flush left with 1120px grid while peeking right */}
      <div
        ref={railRef}
        onScroll={updateScrollButtons}
        className="mt-10 lg:mt-12 flex gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-2"
        style={{
          paddingLeft: 'max(24px, calc((100% - 1120px) / 2))',
          paddingRight: 'max(24px, calc((100% - 1120px) / 2))',
          scrollPaddingLeft: 'max(24px, calc((100% - 1120px) / 2))',
        }}
      >
        {roots.map((root) => {
          const children = childrenByParent.get(root.id) ?? []
          return (
            <article
              key={root.id}
              className="snap-start shrink-0 w-[308px] sm:w-[360px] lg:w-[376px] min-h-[340px] rounded-[28px] bg-white border border-[#E8EDED] hover:border-[#D9DEDF] p-7 sm:p-8 flex flex-col justify-between transition-colors"
            >
              <div>
                <h3 className="text-[28px] sm:text-[30px] leading-[36px] font-semibold text-[#161616] tracking-[-0.02em]">
                  {root.name}
                </h3>

                {children.length > 0 && (
                  <ul className="mt-6 divide-y divide-[#E8EDED] border-t border-b border-[#E8EDED]">
                    {children.map((child) => (
                      <li key={child.id}>
                        <Link
                          href={`/library?category=${encodeURIComponent(child.slug)}`}
                          className="block py-3.5 text-[15px] leading-[22px] font-medium text-[#262A2D] hover:text-[#DD3333] transition-colors"
                        >
                          {child.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-7 pt-2">
                <Link
                  href={`/library?category=${encodeURIComponent(root.slug)}`}
                  className="inline-flex items-center text-[15px] leading-[20px] font-semibold text-[#C52B2B] hover:text-[#DD3333] transition-colors"
                >
                  Xem demo {root.name}
                </Link>
              </div>
            </article>
          )
        })}
      </div>

      {/* Right-aligned scroll controls aligned to 1120px container */}
      {(canPrev || canNext) && (
        <div className="max-w-[1120px] mx-auto px-6 lg:px-0 mt-7 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => scrollRail(-1)}
            disabled={!canPrev}
            aria-label="Xem nhóm nghiệp vụ trước"
            className="h-[40px] px-5 rounded-full border border-[#D9DEDF] bg-white text-[14px] font-medium text-[#161616] hover:border-[#161616] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            Trước
          </button>
          <button
            type="button"
            onClick={() => scrollRail(1)}
            disabled={!canNext}
            aria-label="Xem nhóm nghiệp vụ tiếp theo"
            className="h-[40px] px-5 rounded-full border border-[#D9DEDF] bg-white text-[14px] font-medium text-[#161616] hover:border-[#161616] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            Sau
          </button>
        </div>
      )}
    </section>
  )
}
