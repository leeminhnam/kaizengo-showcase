import Link from 'next/link'
import type { DemoItem } from '@/types/showcase'
import { DemoStageVisual } from './DemoStageVisual'

interface ImmersiveDemoCardProps {
  demo: DemoItem
}

export function ImmersiveDemoCard({ demo }: ImmersiveDemoCardProps) {
  const isWeb = demo.type === 'web'
  const href = isWeb ? `/demo/${demo.slug}/` : `/video/${demo.slug}`
  const metaLine = demo.categoryName
    ? `${demo.typeLabel} - ${demo.categoryName}`
    : demo.typeLabel

  const cardClass = `demo-card group relative isolate block h-[360px] sm:h-[388px] rounded-[28px] overflow-hidden [transform:translateZ(0)] ${
    demo.thumbnailUrl ? 'bg-[#E8EDED]' : 'bg-[#161616]'
  } focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DD3333] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F0F3F3]`

  const content = (
    <>
      <DemoStageVisual
        demo={demo}
        hoverZoom
        showPlayBadge
        playBadgePosition="center"
      />

      {/* Edge-to-edge bottom frosted dock clipped by outer 28px card radius */}
      <div className="absolute -inset-x-px -bottom-px z-10 border-t border-white/15 bg-[#161616]/82 backdrop-blur-xl px-6 py-5">
        <h3 className="text-[20px] leading-[26px] font-semibold text-white tracking-[-0.015em] line-clamp-2">
          {demo.name}
        </h3>

        <div className="demo-card-details">
          <div>
            <p className="mt-2 text-[13px] leading-[18px] font-medium text-[#D2D8DA]">
              {metaLine}
            </p>

            {demo.description && (
              <p className="mt-2 text-[14px] leading-[21px] text-[#D2D8DA] line-clamp-2">
                {demo.description}
              </p>
            )}

            <div className="mt-4">
              <span
                className={`inline-flex items-center justify-center h-[40px] px-5 rounded-full text-[14px] font-semibold transition-colors ${
                  isWeb
                    ? 'bg-[#DD3333] group-hover:bg-[#C52B2B] text-white'
                    : 'bg-white group-hover:bg-[#F0F3F3] text-[#161616]'
                }`}
              >
                {demo.actionLabel}
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  )

  return isWeb ? (
    <a href={href} className={cardClass}>
      {content}
    </a>
  ) : (
    <Link href={href} className={cardClass}>
      {content}
    </Link>
  )
}
