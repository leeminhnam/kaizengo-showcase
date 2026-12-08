import type { Category, DemoItem } from '@/types/showcase'
export interface PublicCategory { id: number; name: string; slug: string; parent_id: number | null; sort_order: number }
export interface PublicDemo {
  id: number; category_id: number; name: string; slug: string; description: string
  type: 'web' | 'video'; thumbnail_url: string | null; source_url: string | null
  embed_url: string | null; sort_order: number
}
export function toCategory(value: PublicCategory): Category {
  return { id: value.id, name: value.name, slug: value.slug, parentId: value.parent_id, sortOrder: value.sort_order, isActive: true }
}
export function toDemo(value: PublicDemo, categories: Category[] = []): DemoItem {
  const category = categories.find(item => item.id === value.category_id)
  return {
    id: value.id, categoryId: value.category_id,
    categorySlug: category?.slug ?? '',
    categoryName: category?.name ?? '',
    name: value.name, libraryTitle: value.name, slug: value.slug, description: value.description,
    type: value.type, typeLabel: value.type === 'web' ? 'Website' : 'Video',
    actionLabel: value.type === 'web' ? 'Mở demo' : 'Xem video',
    visualVariant: value.type === 'video' ? 'video' : 'mesgo',
    thumbnailUrl: value.thumbnail_url ?? undefined, sourceUrl: value.source_url ?? undefined,
    featured: false, sortOrder: value.sort_order, isActive: true,
  }
}
