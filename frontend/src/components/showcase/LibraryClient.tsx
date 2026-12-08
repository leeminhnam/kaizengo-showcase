'use client'

import { SearchOutlined } from '@ant-design/icons'
import { Pagination } from 'antd'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Footer } from '@/components/layout/Footer'
import { Navbar } from '@/components/layout/Navbar'
import { ImmersiveDemoCard } from '@/components/showcase/ImmersiveDemoCard'
import { Button, Input, Modal } from '@/components/ui'
import { type Envelope, type Page } from '@/services/apiClient'
import { toCategory, toDemo, type PublicCategory, type PublicDemo } from '@/services/showcaseApi'
import { useApi } from '@/services/useApi'
import type { Category, DemoType } from '@/types/showcase'

type TypeFilter = 'all' | DemoType

const TYPE_OPTIONS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'web', label: 'Website' },
  { value: 'video', label: 'Video' },
]

function parseTypeFilter(value: string | null): TypeFilter {
  if (value === 'web' || value === 'video') return value
  return 'all'
}

export function LibraryClient() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialCategory = searchParams.get('category') || 'all'
  const initialType = parseTypeFilter(searchParams.get('type'))

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory)
  const [selectedType, setSelectedType] = useState<TypeFilter>(initialType)
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [mobileFilterOpen, setMobileFilterOpen] = useState<boolean>(false)
  const [page, setPage] = useState(1)

  const categoryRemote = useApi<Envelope<PublicCategory[]>>('/categories')
  const rawCategories = (categoryRemote.data?.data ?? []).map(toCategory)
  const allCategories: Category[] = [
    { id: 0, name: 'Tất cả', slug: 'all', parentId: null, sortOrder: 0, isActive: true },
    ...rawCategories,
  ]

  const rootCategories = [...rawCategories]
    .filter((category) => category.parentId === null)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)

  const childrenByParent = new Map<number, Category[]>()
  for (const category of rawCategories) {
    if (category.parentId === null) continue
    const list = childrenByParent.get(category.parentId) ?? []
    list.push(category)
    childrenByParent.set(category.parentId, list)
  }
  for (const list of childrenByParent.values()) {
    list.sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
  }

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all')
    setSelectedType(parseTypeFilter(searchParams.get('type')))
  }, [searchParams])

  const syncUrlParams = (categorySlug: string, typeFilter: TypeFilter) => {
    const params = new URLSearchParams()
    if (categorySlug !== 'all') params.set('category', categorySlug)
    if (typeFilter !== 'all') params.set('type', typeFilter)
    const nextUrl = params.toString() ? `/library?${params.toString()}` : '/library'
    router.replace(nextUrl, { scroll: false })
  }

  const handleSelectCategory = (slug: string) => {
    setSelectedCategory(slug)
    syncUrlParams(slug, selectedType)
    setMobileFilterOpen(false)
  }

  const handleSelectType = (typeFilter: TypeFilter) => {
    setSelectedType(typeFilter)
    syncUrlParams(selectedCategory, typeFilter)
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    setSelectedCategory('all')
    setSelectedType('all')
    router.replace('/library', { scroll: false })
  }

  const query = new URLSearchParams({ page: String(page), page_size: '12' })
  if (selectedCategory !== 'all') query.set('category', selectedCategory)
  if (selectedType !== 'all') query.set('type', selectedType)
  if (searchQuery.trim()) query.set('q', searchQuery.trim())

  const remote = useApi<Page<PublicDemo>>(`/demos?${query}`)
  const filteredDemos = (remote.data?.data ?? []).map((value) => toDemo(value, rawCategories))
  const totalDemos = remote.data?.meta.total ?? 0

  useEffect(() => {
    setPage(1)
  }, [selectedCategory, selectedType, searchQuery])

  const activeCategoryObj =
    allCategories.find((category) => category.slug === selectedCategory) || allCategories[0]
  const activeTypeLabel =
    TYPE_OPTIONS.find((option) => option.value === selectedType)?.label ?? 'Tất cả'
  const hasActiveFilter =
    selectedCategory !== 'all' || selectedType !== 'all' || searchQuery.trim().length > 0

  const renderCategoryTree = (isMobile = false) => (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={() => handleSelectCategory('all')}
        className={`w-full text-left rounded-full px-4 ${
          isMobile ? 'h-[48px] text-[16px]' : 'h-[42px] text-[15px]'
        } font-medium transition-colors cursor-pointer ${
          selectedCategory === 'all'
            ? 'bg-[#161616] text-white'
            : 'bg-transparent text-[#262A2D] hover:bg-white'
        }`}
      >
        Tất cả nghiệp vụ
      </button>

      {rootCategories.map((root) => {
        const isRootActive = selectedCategory === root.slug
        const children = childrenByParent.get(root.id) ?? []

        return (
          <div key={root.id} className="flex flex-col">
            <button
              type="button"
              onClick={() => handleSelectCategory(root.slug)}
              className={`w-full text-left rounded-full px-4 ${
                isMobile ? 'h-[48px] text-[16px]' : 'h-[42px] text-[15px]'
              } font-medium transition-colors cursor-pointer ${
                isRootActive
                  ? 'bg-[#161616] text-white'
                  : 'bg-transparent text-[#161616] hover:bg-white'
              }`}
            >
              {root.name}
            </button>

            {children.length > 0 && (
              <div className="ml-4 pl-3 mt-1 mb-1.5 border-l border-[#D9DEDF] flex flex-col gap-1">
                {children.map((child) => {
                  const isChildActive = selectedCategory === child.slug
                  return (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => handleSelectCategory(child.slug)}
                      className={`w-full text-left rounded-full px-3.5 ${
                        isMobile ? 'h-[42px] text-[15px]' : 'h-[36px] text-[14px]'
                      } transition-colors cursor-pointer ${
                        isChildActive
                          ? 'bg-[#161616] text-white font-medium'
                          : 'bg-transparent text-[#58636B] hover:bg-white hover:text-[#161616]'
                      }`}
                    >
                      {child.name}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )

  return (
    <div className="min-h-screen flex flex-col bg-[#F0F3F3]">
      <Navbar showCta={false} categories={rawCategories} />

      {/* Compact White Header Band */}
      <section className="bg-white border-b border-[#E8EDED]">
        <div className="max-w-[1120px] w-full mx-auto px-6 lg:px-0 py-10 lg:py-12 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="text-[36px] leading-[42px] lg:text-[48px] lg:leading-[54px] font-medium text-[#161616] tracking-[-0.02em]">
              Khám phá demo
            </h1>
            <p className="mt-2.5 text-[16px] lg:text-[18px] leading-[26px] text-[#58636B]">
              Chọn nghiệp vụ và mở một trải nghiệm phù hợp.
            </p>
          </div>

          <p className="text-[15px] leading-[22px] font-medium text-[#58636B] tabular-nums shrink-0">
            {remote.loading ? 'Đang cập nhật...' : `${totalDemos} demo`}
          </p>
        </div>
      </section>

      {/* Main Catalog Band */}
      <main className="flex-1 max-w-[1120px] w-full mx-auto px-6 lg:px-0 py-8 lg:py-12">
        <div className="mb-5 lg:hidden">
          <Button
            variant="ink"
            fullWidth
            onClick={() => setMobileFilterOpen(true)}
            className="!rounded-full !h-[48px]"
          >
            {selectedCategory === 'all'
              ? 'Tất cả nghiệp vụ'
              : `Nghiệp vụ: ${activeCategoryObj.name}`}
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[248px_1fr] gap-8 lg:gap-10 items-start">
          {/* Desktop 2-Level Category Sidebar */}
          <aside className="hidden lg:block sticky top-[112px]" aria-label="Lọc theo nghiệp vụ">
            <h2 className="px-4 mb-3 text-[12px] leading-[16px] font-semibold uppercase tracking-[0.08em] text-[#58636B]">
              Nghiệp vụ
            </h2>
            {renderCategoryTree(false)}
          </aside>

          {/* Right Catalog Column */}
          <div>
            {/* Toolbar: Full-pill Search + Segmented Type Filter */}
            <div className="flex flex-col md:flex-row md:items-center gap-3.5">
              <div className="flex-1">
                <Input
                  id="demo-search"
                  type="search"
                  size="md"
                  label="Tìm theo tên hoặc mô tả demo"
                  srOnlyLabel
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo tên hoặc mô tả demo"
                  leftIcon={<SearchOutlined className="text-[#58636B] mr-1" />}
                  className="!rounded-full !bg-white !border !border-[#58636B]/55 hover:!border-[#161616] focus-within:!border-[#161616] !h-[48px] !px-5 !text-[15px]"
                />
              </div>

              <div
                role="group"
                aria-label="Lọc theo định dạng demo"
                className="inline-flex items-center p-1 rounded-full bg-white border border-[#D9DEDF] shrink-0 self-start md:self-auto"
              >
                {TYPE_OPTIONS.map((option) => {
                  const isSelected = selectedType === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleSelectType(option.value)}
                      className={`h-[40px] px-4 rounded-full text-[14px] font-medium transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#161616] text-white'
                          : 'text-[#58636B] hover:text-[#161616]'
                      }`}
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Active Filter Summary */}
            {hasActiveFilter && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-[14px] leading-[20px] text-[#58636B]">
                  Đang lọc:{' '}
                  <span className="font-medium text-[#161616]">{activeCategoryObj.name}</span>
                  {selectedType !== 'all' && (
                    <>
                      {' '}
                      - Định dạng:{' '}
                      <span className="font-medium text-[#161616]">{activeTypeLabel}</span>
                    </>
                  )}
                  {searchQuery.trim() && (
                    <>
                      {' '}
                      - Từ khóa:{' '}
                      <span className="font-medium text-[#161616]">"{searchQuery.trim()}"</span>
                    </>
                  )}
                </p>

                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="h-[34px] px-4 rounded-full bg-white border border-[#D9DEDF] hover:border-[#161616] text-[13px] font-medium text-[#161616] transition-colors cursor-pointer"
                >
                  Xóa bộ lọc
                </button>
              </div>
            )}

            {/* Demo Grid / Loading / Error / Empty */}
            <div className="mt-6">
              {remote.loading ? (
                <div
                  role="status"
                  aria-label="Đang tải danh sách demo"
                  className="grid grid-cols-1 md:grid-cols-2 gap-6"
                >
                  {[0, 1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="h-[360px] sm:h-[388px] rounded-[28px] bg-[#E3E7E7] animate-pulse"
                    />
                  ))}
                </div>
              ) : remote.error || categoryRemote.error ? (
                <div
                  role="alert"
                  className="rounded-[28px] bg-white border border-[#E8EDED] p-10 text-center"
                >
                  <p className="text-[16px] text-[#58636B]">
                    {remote.error || categoryRemote.error}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      remote.reload()
                      categoryRemote.reload()
                    }}
                    className="mt-5 h-[44px] px-6 rounded-full bg-[#161616] hover:bg-[#262A2D] text-[14px] font-semibold text-white transition-colors cursor-pointer"
                  >
                    Thử lại
                  </button>
                </div>
              ) : filteredDemos.length === 0 ? (
                <div className="rounded-[28px] bg-white border border-[#E8EDED] px-8 py-12 lg:px-10 lg:py-14">
                  <h3 className="text-[26px] lg:text-[30px] leading-[36px] font-medium text-[#161616] tracking-[-0.02em]">
                    {selectedCategory !== 'all'
                      ? `Chưa có demo trong mục ${activeCategoryObj.name}`
                      : 'Không tìm thấy demo phù hợp'}
                  </h3>
                  <p className="mt-3 max-w-[540px] text-[16px] leading-[24px] text-[#58636B]">
                    Thử đổi danh mục, định dạng hoặc từ khóa tìm kiếm.
                  </p>
                  <div className="mt-7">
                    <Button
                      variant="primary"
                      onClick={handleResetFilters}
                      className="!rounded-full !h-[48px] !px-7"
                    >
                      Xem tất cả demo
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filteredDemos.map((demo) => (
                    <ImmersiveDemoCard key={demo.id} demo={demo} />
                  ))}
                </div>
              )}
            </div>

            {/* Right-aligned Pill Pagination */}
            {totalDemos > 0 && (
              <div className="mt-10 flex justify-end">
                <Pagination
                  className="showcase-pagination"
                  current={page}
                  pageSize={12}
                  total={totalDemos}
                  onChange={setPage}
                  showSizeChanger={false}
                />
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />

      {/* Mobile Fullscreen Category Picker */}
      <Modal
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        ariaLabel="Chọn nghiệp vụ"
        variant="fullscreen"
        className="px-6 py-8 bg-[#F0F3F3]"
      >
        <div>
          <h2 className="mt-2 text-[32px] leading-[40px] font-medium text-[#161616] tracking-[-0.02em]">
            Chọn nghiệp vụ
          </h2>

          <div className="mt-8">{renderCategoryTree(true)}</div>

          <p className="mt-8 text-[15px] leading-[22px] text-[#58636B]">
            Chọn một danh mục để lọc danh sách demo theo nghiệp vụ tương ứng.
          </p>
        </div>

        <div className="pt-8">
          <Button
            variant="ink"
            fullWidth
            onClick={() => setMobileFilterOpen(false)}
            className="!rounded-full !h-[50px]"
          >
            Quay lại
          </Button>
        </div>
      </Modal>
    </div>
  )
}
