import type { DemoVisualVariant } from '@/types/showcase'

interface DemoPreviewVisualProps {
  variant: DemoVisualVariant
  compact?: boolean
  thumbnailUrl?: string
  name?: string
}

export function DemoPreviewVisual({ variant, compact = false, thumbnailUrl, name }: DemoPreviewVisualProps) {
  const containerHeight = compact ? 'h-[185px]' : 'h-[225px] md:h-[258px]'

  if (thumbnailUrl) return <img src={thumbnailUrl} alt={name || 'Ảnh demo'} className={`w-full ${containerHeight} rounded-[12px] bg-[#E8EDED] object-contain`} />

  if (variant === 'mesgo') {
    return (
      <div
        className={`relative w-full ${containerHeight} rounded-[12px] bg-[#E8EDED] overflow-hidden flex flex-col justify-between ${
          compact ? 'px-5 py-4' : 'px-[26px] py-[22px]'
        }`}
      >
        <div
          className={`font-medium text-[#262A2D] tracking-[-0.02em] ${
            compact ? 'text-[26px] leading-[30px]' : 'text-[34px] md:text-[36px] leading-[39.6px]'
          }`}
        >
          {name || 'MESGO'}
        </div>

        <span className="text-[11px] leading-[15.4px] font-normal text-[#58636B]">
          Chưa có ảnh đại diện
        </span>
      </div>
    )
  }

  if (variant === 'erpgo') {
    return (
      <div
        className={`relative w-full ${containerHeight} rounded-[12px] bg-[#E8EDED] overflow-hidden flex flex-col justify-between ${
          compact ? 'px-5 py-4' : 'px-[26px] py-[22px]'
        }`}
      >
        <div
          className={`font-medium text-[#262A2D] tracking-[-0.02em] ${
            compact ? 'text-[26px] leading-[30px]' : 'text-[34px] md:text-[36px] leading-[39.6px]'
          }`}
        >
          ERPGO
        </div>

        <div className={`flex flex-col ${compact ? 'gap-1.5' : 'gap-2.5'}`}>
          <div
            className={`w-full ${
              compact ? 'h-[26px]' : 'h-[31px] md:h-[36px]'
            } rounded-[6px] bg-white flex items-center px-[15px] text-[13px] md:text-[14px] font-medium text-[#58636B]`}
          >
            Doanh nghiệp
          </div>
          <div
            className={`w-full ${
              compact ? 'h-[26px]' : 'h-[31px] md:h-[36px]'
            } rounded-[6px] bg-[#262A2D] flex items-center px-[15px] text-[13px] md:text-[14px] font-medium text-white`}
          >
            Nguồn lực
          </div>
          <div
            className={`w-full ${
              compact ? 'h-[26px]' : 'h-[31px] md:h-[36px]'
            } rounded-[6px] bg-white flex items-center px-[15px] text-[13px] md:text-[14px] font-medium text-[#58636B]`}
          >
            Vận hành
          </div>
        </div>

        <span className="text-[11px] leading-[15.4px] font-normal text-[#58636B]">
          Đồ họa minh họa
        </span>
      </div>
    )
  }

  if (variant === 'warehouse') {
    return (
      <div
        className={`relative w-full ${containerHeight} rounded-[12px] bg-[#E8EDED] overflow-hidden flex flex-col justify-between ${
          compact ? 'px-5 py-4' : 'px-[26px] py-[20px]'
        }`}
      >
        <div
          className={`font-medium text-[#262A2D] tracking-[-0.01em] ${
            compact ? 'text-[22px] leading-[28px]' : 'text-[28px] leading-[39.2px]'
          }`}
        >
          Quản lý kho
        </div>

        <div
          className={`flex flex-col items-center justify-center ${
            compact ? 'gap-1 scale-75 origin-center -my-2' : 'gap-1'
          }`}
          aria-hidden="true"
        >
          <div className="flex gap-2">
            <div className="w-[64px] h-[36px] md:h-[40px] rounded-[5px] bg-[#CCD5D7] pt-[14px] px-2">
              <div className="w-full h-px bg-[#A7B3B7]" />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="w-[64px] h-[36px] md:h-[40px] rounded-[5px] bg-[#262A2D] pt-[14px] px-2">
              <div className="w-full h-px bg-[#8B999E]" />
            </div>
            <div className="w-[64px] h-[36px] md:h-[40px] rounded-[5px] bg-[#262A2D] pt-[14px] px-2">
              <div className="w-full h-px bg-[#8B999E]" />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="w-[64px] h-[36px] md:h-[40px] rounded-[5px] bg-[#CCD5D7] pt-[14px] px-2">
              <div className="w-full h-px bg-[#A7B3B7]" />
            </div>
            <div className="w-[64px] h-[36px] md:h-[40px] rounded-[5px] bg-[#CCD5D7] pt-[14px] px-2">
              <div className="w-full h-px bg-[#A7B3B7]" />
            </div>
            <div className="w-[64px] h-[36px] md:h-[40px] rounded-[5px] bg-[#CCD5D7] pt-[14px] px-2">
              <div className="w-full h-px bg-[#A7B3B7]" />
            </div>
          </div>
        </div>

        <span className="text-[11px] leading-[15.4px] font-normal text-[#58636B]">
          Đồ họa minh họa
        </span>
      </div>
    )
  }

  return (
    <div
      className={`relative w-full ${containerHeight} rounded-[12px] bg-[#161616] overflow-hidden`}
    >
      <div className="absolute inset-0 flex items-center justify-center">
        <img
          src="/assets/icon-play.svg"
          alt="Phát video"
          className="w-[52px] h-[52px] transition-transform duration-200 group-hover:scale-105"
        />
      </div>
      <span className="absolute left-[18px] bottom-3 text-[12px] leading-[16.8px] font-normal text-[#D2D8DA]">
        Video demo
      </span>
    </div>
  )
}
