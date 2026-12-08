import Link from 'next/link'

interface BrandLogoProps {
  variant?: 'pill' | 'plain' | 'dark'
  className?: string
  onClick?: () => void
}

export function BrandLogo({ variant = 'pill', className = '', onClick }: BrandLogoProps) {
  if (variant === 'plain') {
    return (
      <Link
        href="/"
        onClick={onClick}
        className={`inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DD3333] rounded ${className}`}
        aria-label="KaizenGo Showcase Trang chủ"
      >
        <img
          src="/assets/logo-kaizengo.png"
          alt="KaizenGo"
          className="h-[44px] w-[112px] md:h-[56px] md:w-[144px] object-contain object-left"
        />
      </Link>
    )
  }

  if (variant === 'dark') {
    return (
      <Link
        href="/"
        onClick={onClick}
        className={`inline-flex items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DD3333] rounded ${className}`}
        aria-label="KaizenGo Showcase Trang chủ"
      >
        <span className="text-[22px] leading-[26px] font-bold tracking-[-0.02em] text-white">
          KaizenGo
        </span>
        <span className="w-px h-[20px] bg-white/25 shrink-0" aria-hidden="true" />
        <span className="text-[18px] leading-[22px] font-semibold tracking-[-0.01em] text-[#D2D8DA]">
          Showcase
        </span>
      </Link>
    )
  }

  return (
    <Link
      href="/"
      onClick={onClick}
      className={`inline-flex items-center w-[232px] sm:w-[248px] h-[52px] md:h-[54px] bg-transparent rounded-[6px] px-2 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DD3333] ${className}`}
      aria-label="KaizenGo Showcase Trang chủ"
    >
      <div className="relative w-[76px] h-[46px] md:h-[48px] overflow-hidden shrink-0">
        <img
          src="/assets/logo-kaizengo.png"
          alt="KaizenGo"
          className="absolute -left-[23px] top-0 w-[120px] h-[48px] max-w-none object-contain mix-blend-multiply"
        />
      </div>
      <span className="w-px h-[22px] md:h-[24px] bg-[#D9DEDF] mx-3 shrink-0" aria-hidden="true" />
      <span className="text-[18px] leading-[21.6px] font-bold text-[#DD3333] tracking-[-0.01em]">
        Showcase
      </span>
    </Link>
  )
}
