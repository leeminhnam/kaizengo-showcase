'use client'

import Link from 'next/link'
import { useLayoutEffect, useRef, useState } from 'react'
import type { DemoItem } from '@/types/showcase'
import { DemoStageVisual } from './DemoStageVisual'

const PILL_HEIGHT = 48

interface HomeDemoExplorerProps {
  demos: DemoItem[]
  failure?: string
}

interface ExplorerItemProps {
  demo: DemoItem
  isActive: boolean
  expandedWidth: number
  onSelect: () => void
}

function ExplorerItem({ demo, isActive, expandedWidth, onSelect }: ExplorerItemProps) {
  const pillRef = useRef<HTMLButtonElement | null>(null)
  const cardRef = useRef<HTMLDivElement | null>(null)
  const [size, setSize] = useState<{ pillWidth: number; cardHeight: number } | null>(null)

  useLayoutEffect(() => {
    const measure = () => {
      const pillEl = pillRef.current
      const cardEl = cardRef.current
      if (!pillEl || !cardEl) return
      const pillWidth = Math.ceil(pillEl.getBoundingClientRect().width)
      const cardHeight = Math.ceil(cardEl.scrollHeight)
      if (pillWidth > 0 && cardHeight > 0) {
        setSize((prev) =>
          prev && prev.pillWidth === pillWidth && prev.cardHeight === cardHeight
            ? prev
            : { pillWidth, cardHeight },
        )
      }
    }

    measure()
    const cardEl = cardRef.current
    if (!cardEl || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(cardEl)
    return () => observer.disconnect()
  }, [demo.name, demo.description, demo.categoryName, expandedWidth])

  const metaLine = demo.categoryName
    ? `${demo.typeLabel} - ${demo.categoryName}`
    : demo.typeLabel
  const isWeb = demo.type === 'web'
  const href = isWeb ? `/demo/${demo.slug}/` : `/video/${demo.slug}`

  const hasMeasured = size !== null && expandedWidth > 0
  const collapsedWidth = hasMeasured ? Math.min(size.pillWidth, expandedWidth) : undefined
  const targetWidth = hasMeasured ? (isActive ? expandedWidth : collapsedWidth) : undefined
  const targetHeight = hasMeasured ? (isActive ? size.cardHeight : PILL_HEIGHT) : undefined

  return (
    <div
      style={
        hasMeasured
          ? {
              width: `${targetWidth}px`,
              height: `${targetHeight}px`,
            }
          : undefined
      }
      className={`relative overflow-hidden rounded-[24px] border backdrop-blur-xl ${
        hasMeasured
          ? 'transition-[width,height,background-color,border-color] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
          : isActive
            ? 'w-full'
            : 'w-fit max-w-full'
      } ${
        isActive
          ? 'bg-[#161616]/82 border-white/22'
          : 'bg-[#161616]/72 hover:bg-[#161616]/84 border-white/16'
      }`}
    >
      {/* Collapsed full-pill trigger (48px height + 24px radius = exact full pill with zero radius morph jump) */}
      <button
        ref={pillRef}
        type="button"
        aria-expanded={isActive}
        tabIndex={isActive ? -1 : 0}
        onClick={onSelect}
        style={expandedWidth > 0 ? { maxWidth: `${expandedWidth}px` } : undefined}
        className={`inline-flex items-center h-[48px] px-5 rounded-[24px] text-left text-[15px] leading-[20px] font-medium text-white whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DD3333] ${
          hasMeasured || isActive ? 'absolute top-0 left-0' : 'relative max-w-full'
        } ${
          isActive
            ? 'opacity-0 pointer-events-none transition-opacity duration-150 ease-out'
            : 'opacity-100 pointer-events-auto transition-opacity duration-200 ease-out delay-100'
        }`}
      >
        <span className="truncate">{demo.name}</span>
      </button>

      {/* Expanded card layer kept at fixed container width so text never reflows during morph */}
      <div
        ref={cardRef}
        aria-hidden={!isActive}
        style={
          expandedWidth > 0
            ? { width: `${expandedWidth}px` }
            : !isActive
              ? { width: '368px' }
              : undefined
        }
        className={`p-6 sm:p-7 ${
          hasMeasured || !isActive ? 'absolute top-0 left-0' : 'relative w-full'
        } ${
          isActive
            ? 'opacity-100 translate-y-0 pointer-events-auto transition-[opacity,transform] duration-300 ease-out delay-100 motion-reduce:delay-0'
            : 'opacity-0 translate-y-1 pointer-events-none transition-[opacity,transform] duration-150 ease-out'
        }`}
      >
        <span className="block text-[13px] leading-[18px] font-medium text-[#D2D8DA]">
          {metaLine}
        </span>

        <h3 className="mt-2 text-[22px] sm:text-[26px] leading-[30px] sm:leading-[32px] font-semibold tracking-[-0.02em] text-white">
          {demo.name}
        </h3>

        {demo.description && (
          <p className="mt-3 text-[15px] leading-[23px] text-[#D2D8DA] line-clamp-3">
            {demo.description}
          </p>
        )}

        <div className="mt-5">
          {isWeb ? (
            <a
              href={href}
              tabIndex={isActive ? 0 : -1}
              className="inline-flex items-center justify-center h-[44px] px-6 rounded-full bg-[#DD3333] hover:bg-[#C52B2B] text-[14px] font-semibold text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {demo.actionLabel}
            </a>
          ) : (
            <Link
              href={href}
              tabIndex={isActive ? 0 : -1}
              className="inline-flex items-center justify-center h-[44px] px-6 rounded-full bg-white hover:bg-[#F0F3F3] text-[14px] font-semibold text-[#161616] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DD3333]"
            >
              {demo.actionLabel}
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}

export function HomeDemoExplorer({ demos, failure }: HomeDemoExplorerProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const stackRef = useRef<HTMLDivElement | null>(null)
  const [expandedWidth, setExpandedWidth] = useState(0)

  useLayoutEffect(() => {
    const node = stackRef.current
    if (!node) return

    const updateWidth = () => {
      const nextWidth = Math.floor(node.clientWidth)
      if (nextWidth > 0) {
        setExpandedWidth((prev) => (prev === nextWidth ? prev : nextWidth))
      }
    }

    updateWidth()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(updateWidth)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  if (failure) {
    return (
      <div
        role="alert"
        className="rounded-[32px] bg-[#F0F3F3] px-8 py-14 text-center text-[16px] text-[#58636B]"
      >
        <p>{failure}</p>
        <Link
          href="/library"
          className="mt-5 inline-flex items-center justify-center h-[44px] px-6 rounded-full bg-[#161616] text-[14px] font-semibold text-white hover:bg-[#262A2D] transition-colors"
        >
          Mở thư viện demo
        </Link>
      </div>
    )
  }

  if (demos.length === 0) {
    return (
      <div className="rounded-[32px] bg-[#F0F3F3] px-8 py-14 text-center text-[16px] text-[#58636B]">
        <p>Chưa có demo được công khai.</p>
        <Link
          href="/library"
          className="mt-5 inline-flex items-center justify-center h-[44px] px-6 rounded-full bg-[#161616] text-[14px] font-semibold text-white hover:bg-[#262A2D] transition-colors"
        >
          Khám phá thư viện
        </Link>
      </div>
    )
  }

  const safeIndex = activeIndex < demos.length ? activeIndex : 0

  return (
    <div className="relative rounded-[28px] lg:rounded-[32px] overflow-hidden bg-[#161616] min-h-[560px] lg:h-[620px]">
      {/* Stacked full-bleed backgrounds with smooth cross-fade + video auto-preview */}
      <div className="absolute inset-0">
        {demos.map((demo, index) => {
          const isCurrent = index === safeIndex
          return (
            <div
              key={demo.id}
              aria-hidden={!isCurrent}
              className={`absolute inset-0 transition-opacity duration-500 motion-reduce:duration-150 ${
                isCurrent ? 'opacity-100 z-[1]' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              <DemoStageVisual
                demo={demo}
                active={isCurrent}
                autoPreviewVideo
                previewSeconds={6}
                showPlayBadge
                playBadgePosition="right-center"
              />
            </div>
          )
        })}
        {/* Flat dark scrim for high legibility of left glass controls over bright photos/videos */}
        <div
          className="absolute inset-0 z-[2] bg-[#161616]/35 pointer-events-none"
          aria-hidden="true"
        />
      </div>

      {/* Floating left frosted-glass morphing stack */}
      <div className="relative z-10 flex flex-col justify-end lg:justify-center p-5 sm:p-8 lg:p-10 min-h-[560px] lg:min-h-[620px]">
        <div ref={stackRef} className="w-full max-w-[368px] flex flex-col items-start gap-3">
          {demos.map((demo, index) => (
            <ExplorerItem
              key={demo.id}
              demo={demo}
              isActive={index === safeIndex}
              expandedWidth={expandedWidth}
              onSelect={() => setActiveIndex(index)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
