import { Button } from '@/components/ui'

interface CoreValue {
  code: string
  title: string
  description: string
}

const CORE_VALUES: CoreValue[] = [
  {
    code: '01',
    title: 'Vì khách hàng',
    description:
      'Luôn lan tỏa năng lượng tích cực và đổi mới trong từng tương tác; sẵn sàng Kaizen để đưa ra giải pháp tối ưu sớm nhất và hỗ trợ khách hàng mọi lúc, mọi nơi.',
  },
  {
    code: '02',
    title: 'Luôn sáng tạo',
    description:
      'Tìm tòi ý tưởng và liên tục đổi mới công nghệ để bắt kịp xu hướng, luôn tối giản giải pháp và đề cao sự phù hợp, hiệu quả về chi phí cho khách hàng.',
  },
  {
    code: '03',
    title: 'Tăng tốc độ',
    description:
      'Luôn tiêu chuẩn hóa hiệu suất làm việc nhóm và cá nhân thông qua hành động, kết quả thực tế và phản hồi trực tiếp từ khách hàng.',
  },
  {
    code: '04',
    title: 'Làm việc nhóm',
    description:
      'Thích ứng và hòa nhập nhanh dựa trên mục tiêu chung, tôn trọng sự khác biệt và luôn đặt lợi ích của khách hàng lên trên hết.',
  },
  {
    code: '05',
    title: 'Sống liêm chính',
    description:
      'Giữ lối sống tử tế và trung thực, luôn chính trực thể hiện quan điểm khi làm việc cùng khách hàng, đối tác và đồng nghiệp.',
  },
  {
    code: '06',
    title: 'Vững niềm tin',
    description:
      'Tin tưởng vào năng lực đội ngũ KaizenGo với sự hòa quyện giữa kinh nghiệm vững vàng và sức trẻ năng động, bình tĩnh ứng phó khó khăn để tạo bứt phá.',
  },
  {
    code: '07',
    title: 'Bền ý chí',
    description:
      'Giữ vững tinh thần khởi nghiệp để nắm bắt mọi cơ hội dù nhỏ, nói tiết chế để làm tập trung và luôn coi mục tiêu cao, gian khó là thử thách để vượt qua.',
  },
  {
    code: '08',
    title: 'Đón thành công',
    description:
      'Tự hào nhưng không tự mãn, không ngừng học hỏi và phát triển đội ngũ kế cận; luôn hướng đến sự bền vững và tự đổi mới trước thách thức phía trước.',
  },
]

const CAPABILITIES = ['Phần mềm MESGO', 'Phần mềm ERPGO', 'Phần cứng IoT / IIoT', 'Tư vấn sản xuất']

export function HomeAboutSection() {
  return (
    <section id="ve-kaizengo" className="bg-white py-[72px] lg:py-[112px] scroll-mt-24">
      <div className="max-w-[1120px] mx-auto px-6 lg:px-0">
        {/* Top intro + commitment / CTA split */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-14 items-start">
          <div>
            <p className="text-[13px] leading-[18px] font-semibold uppercase tracking-[0.08em] text-[#C52B2B]">
              Về KaizenGo
            </p>
            <h2 className="mt-3 text-[34px] leading-[40.8px] lg:text-[44px] lg:leading-[52px] font-medium text-[#161616] tracking-[-0.02em]">
              Thay đổi để phát triển.
            </h2>
            <p className="mt-5 text-[17px] leading-[27px] text-[#58636B]">
              KaizenGo là đơn vị cung cấp giải pháp chuyên sâu cho nhiều lĩnh vực sản xuất, bao gồm
              phần cứng (IoT), phần mềm MESGO và ERPGO trên cả Mobile và Web.
            </p>
            <p className="mt-4 text-[16px] leading-[26px] text-[#58636B]">
              Với phương châm &ldquo;Mang lại giá trị thực cho doanh nghiệp&rdquo;, KaizenGo đồng
              hành cùng khách hàng từ tư vấn thực chiến đến triển khai và hỗ trợ vận hành bền vững.
            </p>

            <div className="mt-7 flex flex-wrap gap-2.5">
              {CAPABILITIES.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center h-[36px] px-4 rounded-full bg-[#F0F3F3] text-[14px] font-medium text-[#262A2D]"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-[28px] bg-[#F0F3F3] p-8 sm:p-10">
            <span className="block w-10 h-[3px] bg-[#DD3333]" aria-hidden="true" />
            <h3 className="mt-5 text-[28px] sm:text-[32px] leading-[36px] sm:leading-[40px] font-medium text-[#161616] tracking-[-0.02em]">
              Bắt đầu từ một
              <br />
              trải nghiệm thực tế.
            </h3>
            <p className="mt-4 text-[15px] leading-[24px] text-[#58636B]">
              Cam kết chất lượng - Giải pháp tối ưu - Hỗ trợ sau tư vấn.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Button
                href="/library"
                variant="primary"
                className="!rounded-full !h-[50px] !px-7 !text-[15px]"
              >
                Khám phá thư viện
              </Button>
              <a
                href="https://kaizengo.vn/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center h-[50px] px-6 rounded-full border border-[#D9DEDF] bg-white hover:border-[#161616] text-[14px] font-semibold text-[#161616] transition-colors"
              >
                Tìm hiểu thêm
              </a>
            </div>
          </div>
        </div>

        {/* 8 Core Values */}
        <div className="mt-16 lg:mt-20 pt-12 lg:pt-14 border-t border-[#E8EDED]">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <p className="text-[13px] leading-[18px] font-semibold uppercase tracking-[0.08em] text-[#C52B2B]">
                Văn hóa doanh nghiệp
              </p>
              <h3 className="mt-2.5 text-[28px] leading-[34px] lg:text-[34px] lg:leading-[42px] font-medium text-[#161616] tracking-[-0.02em]">
                8 giá trị cốt lõi
              </h3>
            </div>
            <p className="max-w-[440px] text-[15px] leading-[23px] text-[#58636B]">
              Kim chỉ nam định hướng cách đội ngũ KaizenGo xây dựng sản phẩm, tư vấn và đồng hành
              cùng doanh nghiệp.
            </p>
          </div>

          <div className="mt-8 lg:mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CORE_VALUES.map((value) => (
              <article
                key={value.code}
                className="rounded-[24px] bg-[#F0F3F3] hover:bg-white border border-transparent hover:border-[#D9DEDF] p-6 transition-colors duration-200"
              >
                <span className="text-[13px] leading-[18px] font-semibold text-[#C52B2B] tabular-nums">
                  {value.code}
                </span>
                <h4 className="mt-3 text-[19px] leading-[25px] font-semibold text-[#161616] tracking-[-0.01em]">
                  {value.title}
                </h4>
                <p className="mt-2.5 text-[14px] leading-[22px] text-[#58636B]">
                  {value.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
