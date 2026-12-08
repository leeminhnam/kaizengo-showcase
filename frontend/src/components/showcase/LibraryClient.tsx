'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { BrandLogo } from '@/components/layout/BrandLogo'
import { Footer } from '@/components/layout/Footer'
import { DemoPreviewVisual } from '@/components/showcase/DemoPreviewVisual'
import { Button, Card, CardTitle, EmptyState, Input, Modal } from '@/components/ui'
import { CATEGORIES, DEMOS } from '@/data/showcase'

export function LibraryClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialCategory = searchParams.get('category') || 'all'
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory)
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [mobileFilterOpen, setMobileFilterOpen] = useState<boolean>(false)

  useEffect(() => {
    const paramCat = searchParams.get('category') || 'all'
    setSelectedCategory(paramCat)
  }, [searchParams])

  const activeCategoryObj =
    CATEGORIES.find((c) => c.slug === selectedCategory) || CATEGORIES[0]

  const handleSelectCategory = (slug: string) => {
    setSelectedCategory(slug)
    if (slug === 'all') {
      router.replace('/library', { scroll: false })
    } else {
      router.replace(`/library?category=${encodeURIComponent(slug)}`, { scroll: false })
    }
    setMobileFilterOpen(false)
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    handleSelectCategory('all')
  }

  const filteredDemos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return DEMOS.filter((demo) => {
      if (!demo.isActive) return false
      const matchesCat =
        selectedCategory === 'all' || demo.categorySlug === selectedCategory
      const matchesQuery =
        !q ||
        demo.name.toLowerCase().includes(q) ||
        demo.libraryTitle.toLowerCase().includes(q) ||
        demo.description.toLowerCase().includes(q)
      return matchesCat && matchesQuery
    })
  }, [selectedCategory, searchQuery])

  const hasActiveFilter = selectedCategory !== 'all' || searchQuery.trim().length > 0

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <header className="w-full border-b border-[#F0F3F3] bg-white sticky top-0 z-40">
        <div className="max-w-[1296px] mx-auto px-6 lg:px-8 h-[76px] lg:h-[92px] flex items-center justify-between">
          <BrandLogo variant="plain" />
          <Link
            href="/"
            className="text-[16px] leading-[22.4px] font-medium text-[#161616] hover:text-[#DD3333] transition-colors"
          >
            Quay lại
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-[1296px] w-full mx-auto px-6 lg:px-8 pt-10 lg:pt-14 pb-20 lg:pb-28">
        <div>
          <h1 className="text-[42px] leading-[47.88px] lg:text-[56px] lg:leading-[64.96px] font-medium text-[#161616] tracking-[-0.02em]">
            Khám phá demo
          </h1>
          <p className="mt-4 lg:mt-5 text-[16px] lg:text-[21px] leading-[24px] lg:leading-[29.4px] font-normal text-[#5C6268]">
            Chọn nghiệp vụ và mở một trải nghiệm phù hợp.
          </p>
        </div>

        <div className="mt-8 lg:mt-10">
          <Input
            id="demo-search"
            type="search"
            label="Tìm theo tên hoặc mô tả demo"
            srOnlyLabel
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên hoặc mô tả demo"
          />
        </div>

        <div className="mt-5 lg:hidden">
          <Button variant="ink" fullWidth onClick={() => setMobileFilterOpen(true)}>
            {selectedCategory === 'all'
              ? 'Tất cả nghiệp vụ'
              : `Nghiệp vụ: ${activeCategoryObj.name}`}
          </Button>
        </div>

        <div className="mt-10 lg:mt-14 grid grid-cols-1 lg:grid-cols-[250px_1fr] gap-8 lg:gap-12 items-start">
          <aside className="hidden lg:block sticky top-[116px]" aria-label="Lọc theo nghiệp vụ">
            <h2 className="text-[22px] leading-[30.8px] font-medium text-[#161616]">Nghiệp vụ</h2>
            <div className="mt-6 flex flex-col gap-3">
              {CATEGORIES.map((category) => {
                const isActive = selectedCategory === category.slug
                return (
                  <Button
                    key={category.id}
                    variant={isActive ? 'ink' : 'ghost'}
                    size="md"
                    onClick={() => handleSelectCategory(category.slug)}
                    className="w-[250px] justify-start px-4"
                  >
                    {category.name}
                  </Button>
                )
              })}
            </div>
          </aside>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <p className="text-[15px] leading-[21px] text-[#5C6268]">
                {hasActiveFilter ? (
                  <>
                    Bộ lọc đang chọn:{' '}
                    <span className="font-medium text-[#161616]">{activeCategoryObj.name}</span>
                    {searchQuery.trim() && (
                      <>
                        {' '}
                        · Từ khóa:{' '}
                        <span className="font-medium text-[#161616]">"{searchQuery.trim()}"</span>
                      </>
                    )}
                  </>
                ) : (
                  'Dữ liệu minh họa cho prototype'
                )}
              </p>

              {hasActiveFilter && (
                <Button variant="ink" size="sm" onClick={handleResetFilters}>
                  Xóa bộ lọc
                </Button>
              )}
            </div>

            {filteredDemos.length === 0 ? (
              <EmptyState
                title={
                  selectedCategory !== 'all'
                    ? `Chưa có demo trong mục ${activeCategoryObj.name}`
                    : 'Không tìm thấy demo phù hợp'
                }
                description="Trạng thái minh họa để xem cách phản hồi khi danh mục chưa có nội dung."
                action={
                  <Button
                    variant="primary"
                    onClick={handleResetFilters}
                    className="w-full sm:w-[258px]"
                  >
                    Xem tất cả demo
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                {filteredDemos.map((demo) => (
                  <Card
                    key={demo.id}
                    variant="compact"
                    className="group flex flex-col justify-between"
                  >
                    <div>
                      <Link href={`/demo/${demo.slug}`} className="block">
                        <DemoPreviewVisual variant={demo.visualVariant} compact />
                      </Link>
                      <p className="mt-5 text-[14px] leading-[19.6px] font-medium text-[#C52B2B]">
                        {demo.typeLabel}
                      </p>
                      <CardTitle className="mt-2 text-[#161616]">{demo.libraryTitle}</CardTitle>
                    </div>

                    <Button href={`/demo/${demo.slug}`} variant="ink" fullWidth className="mt-5">
                      {demo.actionLabel}
                    </Button>
                  </Card>
                ))}
              </div>
            )}

            <p className="mt-12 text-[15px] lg:text-[16px] leading-[22.4px] text-[#5C6268]">
              Tên danh mục và demo sẽ dùng dữ liệu thật sau khi xác nhận.
            </p>
          </div>
        </div>
      </main>

      <Footer />

      <Modal
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        ariaLabel="Chọn nghiệp vụ"
        variant="fullscreen"
        className="px-6 py-10"
      >
        <div>
          <h2 className="mt-4 text-[34px] leading-[47.6px] font-medium text-[#161616]">
            Chọn nghiệp vụ
          </h2>

          <div className="mt-12 flex flex-col gap-5">
            {CATEGORIES.map((category) => {
              const isActive = selectedCategory === category.slug
              return (
                <Button
                  key={category.id}
                  variant={isActive ? 'ink' : 'secondary'}
                  fullWidth
                  onClick={() => handleSelectCategory(category.slug)}
                >
                  {category.name}
                </Button>
              )
            })}
          </div>

          <p className="mt-12 text-[16px] leading-[22.4px] text-[#5C6268]">
            Chọn một danh mục để lọc danh sách demo theo nghiệp vụ tương ứng.
          </p>
        </div>

        <div className="pt-8">
          <Button variant="ink" fullWidth onClick={() => setMobileFilterOpen(false)}>
            Quay lại
          </Button>
        </div>
      </Modal>
    </div>
  )
}
