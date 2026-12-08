export type DemoType = 'web' | 'video'

export type DemoVisualVariant = 'mesgo' | 'erpgo' | 'warehouse' | 'video'

export interface Category {
  id: number
  name: string
  slug: string
  parentId: number | null
  sortOrder: number
  isActive: boolean
}

export interface DemoItem {
  id: number
  categoryId: number
  categorySlug: string
  categoryName?: string
  name: string
  libraryTitle: string
  slug: string
  description: string
  type: DemoType
  typeLabel: string
  actionLabel: string
  visualVariant: DemoVisualVariant
  thumbnailUrl?: string
  sourceUrl?: string
  featured: boolean
  sortOrder: number
  isActive: boolean
}

export interface PartnerLogo {
  id: string
  name: string
  logoUrl: string
}
