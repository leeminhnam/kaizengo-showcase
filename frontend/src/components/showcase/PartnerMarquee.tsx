import { PARTNER_LOGOS } from '@/data/showcase'

export function PartnerMarquee() {
  const repeatedLogos = [...PARTNER_LOGOS, ...PARTNER_LOGOS]

  return (
    <div className="w-full flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-10">
      <p className="text-[14px] leading-[19.6px] lg:leading-[21px] font-medium text-white shrink-0 lg:w-[150px]">
        <span className="lg:hidden">Đối tác của chúng tôi</span>
        <span className="hidden lg:inline">
          Đối tác của
          <br />
          chúng tôi
        </span>
      </p>

      <div
        className="partner-marquee-container relative flex-1 overflow-hidden h-[64px] lg:h-[74px] flex items-center"
        aria-label="Danh sách đối tác của KaizenGo"
      >
        <div className="partner-marquee-track items-center">
          {repeatedLogos.map((partner, idx) => (
            <div
              key={`${partner.id}-${idx}`}
              className="flex items-center justify-center w-[150px] h-[56px] px-[18px] shrink-0"
            >
              <img
                src={partner.logoUrl}
                alt={partner.name}
                loading="lazy"
                className="w-[114px] h-[42px] object-contain opacity-95 select-none"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
