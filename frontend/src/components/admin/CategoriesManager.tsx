'use client'

import {
  DeleteOutlined,
  EditOutlined,
  FolderOutlined,
  InfoCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons'
import {
  DndContext,
  DragOverlay,
  closestCenter,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  Alert,
  App as AntdApp,
  Button,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Skeleton,
  Switch,
  Tooltip,
} from 'antd'
import { useEffect, useState } from 'react'
import { DragHandle, DropIndicator, useAdminDndSensors } from '@/components/admin/AdminDnd'
import { apiRequest, errorMessage, type Envelope } from '@/services/apiClient'
import { useApi } from '@/services/useApi'
import type { CategoryRecord } from '@/types/admin'

interface CategoryFormValues {
  name: string
  slug: string
  parent_id: number | null
  sort_order: number
  is_active: boolean
}

function toSlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function rebuildHierarchyFlat(
  roots: CategoryRecord[],
  childrenByParent: Map<number, CategoryRecord[]>
): CategoryRecord[] {
  const flat: CategoryRecord[] = []
  for (const root of roots) {
    flat.push(root)
    const kids = childrenByParent.get(root.id)
    if (kids?.length) flat.push(...kids)
  }
  return flat
}

function SortableCategoryRow({
  cat,
  parentName,
  dragDisabled,
  disabledTip,
  dropPosition,
  onEdit,
  onDelete,
}: {
  cat: CategoryRecord
  parentName: string | null
  dragDisabled: boolean
  disabledTip: string
  dropPosition: 'top' | 'bottom' | null
  onEdit: (record: CategoryRecord) => void
  onDelete: (record: CategoryRecord) => void
}) {
  const isChild = cat.parent_id !== null
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: cat.id,
    disabled: dragDisabled,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <tr
      ref={setNodeRef}
      style={style}
      className={`h-[62px] transition-colors ${
        isDragging
          ? 'bg-[#F8F9FA] opacity-40'
          : isChild
            ? 'bg-[#FCFDFD] hover:bg-[#F7F9FA]'
            : 'bg-white hover:bg-[#FAFBFB]'
      } ${
        dropPosition === 'top'
          ? '[&>td]:shadow-[inset_0_2px_0_0_#DD3333]'
          : dropPosition === 'bottom'
            ? '[&>td]:shadow-[inset_0_-2px_0_0_#DD3333]'
            : ''
      }`}
    >
      <td className="pl-3 pr-1 py-2.5 w-[44px]">
        <DragHandle
          disabled={dragDisabled}
          disabledTip={disabledTip}
          label={`Kéo thả đổi thứ tự danh mục ${cat.name}`}
          attributes={attributes}
          listeners={listeners}
        />
      </td>

      <td className="pl-2 pr-3 py-2.5">
        <div className={`flex items-center gap-2.5 ${isChild ? 'pl-6' : ''}`}>
          {isChild ? (
            <span
              aria-hidden="true"
              className="inline-block w-3 h-3 -mt-2 border-l-[1.5px] border-b-[1.5px] border-[#859099] rounded-bl-[3px] shrink-0"
            />
          ) : (
            <FolderOutlined className="text-[15px] text-[#2D3339] shrink-0" />
          )}
          <div className="min-w-0">
            <div
              className={`text-[13.5px] leading-[18px] text-[#161616] truncate ${
                isChild ? 'font-medium' : 'font-semibold'
              }`}
            >
              {cat.name}
            </div>
            <div className="text-[11.5px] leading-[15px] text-[#58636B] truncate">
              /{cat.slug}
            </div>
          </div>
        </div>
      </td>

      <td className="px-3 py-2.5">
        {isChild ? (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] bg-[#F2F4F5] border border-[#DCE1E5] text-[12px] font-medium text-[#2D3339]">
            {parentName || '-'}
          </span>
        ) : (
          <span className="text-[12.5px] text-[#58636B]">Danh mục gốc</span>
        )}
      </td>

      <td className="px-3 py-2.5 text-center text-[13px] font-medium text-[#2D3339] tabular-nums">
        {cat.sort_order}
      </td>

      <td className="px-3 py-2.5">
        {cat.is_active ? (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] bg-[#EAF7EF] border border-[#BFE5CE] text-[12px] font-medium text-[#1D6B3A]">
            Hiển thị
          </span>
        ) : (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] bg-[#F2F4F5] border border-[#DCE1E5] text-[12px] font-medium text-[#58636B]">
            Ẩn
          </span>
        )}
      </td>

      <td className="pl-3 pr-4 py-2.5">
        <div className="flex items-center justify-end gap-1.5">
          <Tooltip title="Chỉnh sửa">
            <button
              type="button"
              onClick={() => onEdit(cat)}
              aria-label={`Sửa ${cat.name}`}
              className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] border border-[#E8ECEE] bg-white text-[#2D3339] hover:border-[#58636B] hover:text-[#161616] transition-colors cursor-pointer"
            >
              <EditOutlined className="text-[14px]" />
            </button>
          </Tooltip>
          <Tooltip title="Xóa danh mục">
            <button
              type="button"
              onClick={() => onDelete(cat)}
              aria-label={`Xóa ${cat.name}`}
              className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] border border-[#F3C4C4] bg-white text-[#DD3333] hover:bg-[#FDF0F0] transition-colors cursor-pointer"
            >
              <DeleteOutlined className="text-[14px]" />
            </button>
          </Tooltip>
        </div>
      </td>
    </tr>
  )
}

function SortableMobileCategoryCard({
  cat,
  parentName,
  dragDisabled,
  disabledTip,
  dropPosition,
  onEdit,
  onDelete,
}: {
  cat: CategoryRecord
  parentName: string | null
  dragDisabled: boolean
  disabledTip: string
  dropPosition: 'top' | 'bottom' | null
  onEdit: (record: CategoryRecord) => void
  onDelete: (record: CategoryRecord) => void
}) {
  const isChild = cat.parent_id !== null
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: cat.id,
    disabled: dragDisabled,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div ref={setNodeRef} style={style} className={isChild ? 'pl-4' : ''}>
      {dropPosition === 'top' && (
        <div className="mb-2">
          <DropIndicator />
        </div>
      )}
      <div
        className={`rounded-[8px] border p-3 flex items-start gap-2 transition-colors ${
          isDragging
            ? 'bg-[#F8F9FA] border-dashed border-[#D9DEDF] opacity-40'
            : 'bg-white border-[#E8ECEE]'
        }`}
      >
        <div className="pt-0.5 shrink-0">
          <DragHandle
            disabled={dragDisabled}
            disabledTip={disabledTip}
            label={`Kéo thả đổi thứ tự danh mục ${cat.name}`}
            attributes={attributes}
            listeners={listeners}
          />
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {isChild ? (
                <span
                  aria-hidden="true"
                  className="inline-block w-3 h-3 -mt-2 border-l-[1.5px] border-b-[1.5px] border-[#859099] rounded-bl-[3px] shrink-0"
                />
              ) : (
                <FolderOutlined className="text-[15px] text-[#2D3339] shrink-0" />
              )}
              <div className="min-w-0">
                <div
                  className={`text-[13.5px] leading-[18px] text-[#161616] truncate ${
                    isChild ? 'font-medium' : 'font-semibold'
                  }`}
                >
                  {cat.name}
                </div>
                <div className="text-[11.5px] text-[#58636B] truncate">/{cat.slug}</div>
              </div>
            </div>

            {cat.is_active ? (
              <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] bg-[#EAF7EF] border border-[#BFE5CE] text-[11.5px] font-medium text-[#1D6B3A] shrink-0">
                Hiển thị
              </span>
            ) : (
              <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] bg-[#F2F4F5] border border-[#DCE1E5] text-[11.5px] font-medium text-[#58636B] shrink-0">
                Ẩn
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] text-[#58636B]">
              {isChild
                ? `Thuộc: ${parentName || '-'} · #${cat.sort_order}`
                : `Danh mục gốc · #${cat.sort_order}`}
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onEdit(cat)}
                aria-label={`Sửa ${cat.name}`}
                className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] border border-[#E8ECEE] bg-white text-[#2D3339] cursor-pointer"
              >
                <EditOutlined className="text-[14px]" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(cat)}
                aria-label={`Xóa ${cat.name}`}
                className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] border border-[#F3C4C4] bg-white text-[#DD3333] cursor-pointer"
              >
                <DeleteOutlined className="text-[14px]" />
              </button>
            </div>
          </div>
        </div>
      </div>
      {dropPosition === 'bottom' && (
        <div className="mt-2">
          <DropIndicator />
        </div>
      )}
    </div>
  )
}

export function CategoriesManager() {
  const { message, modal } = AntdApp.useApp()
  const sensors = useAdminDndSensors()
  const remote = useApi<Envelope<CategoryRecord[]>>('/admin/categories')
  const [localCategories, setLocalCategories] = useState<CategoryRecord[]>([])
  const [search, setSearch] = useState('')
  const [visibilityFilter, setVisibilityFilter] = useState<string>('all')
  const [saving, setSaving] = useState(false)
  const [reordering, setReordering] = useState(false)
  const [activeDrag, setActiveDrag] = useState<{ id: number; scope: 'desktop' | 'mobile' } | null>(null)
  const [overId, setOverId] = useState<number | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<CategoryRecord | null>(null)
  const [form] = Form.useForm<CategoryFormValues>()

  useEffect(() => {
    setLocalCategories(remote.data?.data ?? [])
  }, [remote.data])

  const parentMap = new Map(localCategories.map((category) => [category.id, category.name]))
  const siblingCountByParent = new Map<number | null, number>()
  for (const c of localCategories) {
    siblingCountByParent.set(c.parent_id, (siblingCountByParent.get(c.parent_id) ?? 0) + 1)
  }

  const rootCount = siblingCountByParent.get(null) ?? 0
  const childCount = localCategories.length - rootCount

  const normalizedSearch = search.trim().toLowerCase()
  const filteredCategories = localCategories.filter((cat) => {
    if (visibilityFilter === 'visible' && !cat.is_active) return false
    if (visibilityFilter === 'hidden' && cat.is_active) return false
    if (normalizedSearch) {
      const hitName = cat.name.toLowerCase().includes(normalizedSearch)
      const hitSlug = cat.slug.toLowerCase().includes(normalizedSearch)
      if (!hitName && !hitSlug) return false
    }
    return true
  })

  const hasActiveFilter = Boolean(normalizedSearch) || visibilityFilter !== 'all'

  useEffect(() => {
    if (!modalOpen) return
    form.resetFields()
    if (editing) {
      form.setFieldsValue({
        name: editing.name,
        slug: editing.slug,
        parent_id: editing.parent_id,
        sort_order: editing.sort_order,
        is_active: editing.is_active,
      })
    } else {
      form.setFieldsValue({
        parent_id: null,
        sort_order: rootCount + 1,
        is_active: true,
      })
    }
  }, [modalOpen, editing, form])

  const handleDragStart = (scope: 'desktop' | 'mobile') => (event: DragStartEvent) => {
    const id = Number(event.active.id)
    setActiveDrag({ id, scope })
    setOverId(id)
  }

  const handleDragOver = (event: DragOverEvent) => {
    setOverId(event.over ? Number(event.over.id) : null)
  }

  const handleDragCancel = () => {
    setActiveDrag(null)
    setOverId(null)
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveDrag(null)
    setOverId(null)
    const { active, over } = event
    if (!over || active.id === over.id) return

    const activeCat = localCategories.find((c) => c.id === Number(active.id))
    const overCat = localCategories.find((c) => c.id === Number(over.id))
    if (!activeCat || !overCat) return

    // Enforce 2-level safety: only reorder within the exact same parent_id level
    if (activeCat.parent_id !== overCat.parent_id) return

    const previous = localCategories
    const roots = localCategories.filter((c) => c.parent_id === null)
    const childrenByParent = new Map<number, CategoryRecord[]>()
    for (const c of localCategories) {
      if (c.parent_id !== null) {
        const list = childrenByParent.get(c.parent_id) ?? []
        list.push(c)
        childrenByParent.set(c.parent_id, list)
      }
    }

    let updatedGroup: CategoryRecord[] = []
    let nextFlat: CategoryRecord[] = previous

    if (activeCat.parent_id === null) {
      const oldIdx = roots.findIndex((c) => c.id === activeCat.id)
      const newIdx = roots.findIndex((c) => c.id === overCat.id)
      if (oldIdx < 0 || newIdx < 0) return
      updatedGroup = arrayMove(roots, oldIdx, newIdx).map((c, idx) => ({
        ...c,
        sort_order: idx + 1,
      }))
      nextFlat = rebuildHierarchyFlat(updatedGroup, childrenByParent)
    } else {
      const siblings = childrenByParent.get(activeCat.parent_id) ?? []
      const oldIdx = siblings.findIndex((c) => c.id === activeCat.id)
      const newIdx = siblings.findIndex((c) => c.id === overCat.id)
      if (oldIdx < 0 || newIdx < 0) return
      updatedGroup = arrayMove(siblings, oldIdx, newIdx).map((c, idx) => ({
        ...c,
        sort_order: idx + 1,
      }))
      childrenByParent.set(activeCat.parent_id, updatedGroup)
      nextFlat = rebuildHierarchyFlat(roots, childrenByParent)
    }

    setLocalCategories(nextFlat)

    const changed = updatedGroup.filter((item) => {
      const prev = previous.find((p) => p.id === item.id)
      return prev && prev.sort_order !== item.sort_order
    })
    if (changed.length === 0) return

    setReordering(true)
    try {
      // shortcut: sequential PATCH per changed sibling until a bulk reorder endpoint is approved in api-contract.md
      for (const item of changed) {
        await apiRequest(`/admin/categories/${item.id}`, {
          method: 'PATCH',
          body: { sort_order: item.sort_order },
        })
      }
      message.success('Đã cập nhật thứ tự danh mục')
      remote.reload()
    } catch (error) {
      setLocalCategories(previous)
      message.error(`Không thể lưu thứ tự: ${errorMessage(error)}`)
    } finally {
      setReordering(false)
    }
  }

  const activeId = activeDrag?.id ?? null
  const activeCat =
    activeId !== null ? filteredCategories.find((c) => c.id === activeId) ?? null : null
  const overCat =
    overId !== null ? filteredCategories.find((c) => c.id === overId) ?? null : null

  const activeIndex =
    activeId !== null ? filteredCategories.findIndex((c) => c.id === activeId) : -1
  const validSameLevelOver =
    activeCat !== null &&
    overCat !== null &&
    activeCat.id !== overCat.id &&
    activeCat.parent_id === overCat.parent_id

  const getDropPosition = (
    scope: 'desktop' | 'mobile',
    rowId: number,
    idx: number
  ): 'top' | 'bottom' | null => {
    if (activeDrag?.scope !== scope || !validSameLevelOver || rowId !== overId) return null
    return idx < activeIndex ? 'top' : 'bottom'
  }

  let targetOrderPreview: number | null = null
  if (validSameLevelOver && activeCat && overCat) {
    const siblings = filteredCategories.filter((c) => c.parent_id === activeCat.parent_id)
    const idx = siblings.findIndex((c) => c.id === overCat.id)
    if (idx >= 0) targetOrderPreview = idx + 1
  }

  const dragOverlayContent = activeCat ? (
    <div className="w-full rounded-[8px] border border-[#DD3333] bg-white shadow-[0_12px_28px_rgba(22,22,22,0.16)] px-3.5 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <DragHandle active label="Đang kéo" />
        {activeCat.parent_id !== null ? (
          <span className="inline-block w-3 h-3 -mt-2 border-l-[1.5px] border-b-[1.5px] border-[#859099] rounded-bl-[3px] shrink-0" />
        ) : (
          <FolderOutlined className="text-[15px] text-[#2D3339] shrink-0" />
        )}
        <div className="min-w-0">
          <div className="text-[13.5px] font-semibold text-[#161616] truncate">
            {activeCat.name}
          </div>
          <div className="text-[11.5px] text-[#58636B] truncate">
            /{activeCat.slug}
            {activeCat.parent_id
              ? ` · Thuộc ${parentMap.get(activeCat.parent_id) || '-'}`
              : ' · Danh mục gốc'}
          </div>
        </div>
      </div>

      {targetOrderPreview !== null && (
        <span className="text-[12.5px] font-semibold text-[#DD3333] tabular-nums shrink-0">
          → #{targetOrderPreview}
        </span>
      )}
    </div>
  ) : null

  const openCreateModal = () => {
    setEditing(null)
    setModalOpen(true)
  }

  const openEditModal = (record: CategoryRecord) => {
    setEditing(record)
    setModalOpen(true)
  }

  const handleSave = async () => {
    const values = await form.validateFields()
    setSaving(true)
    try {
      await apiRequest(`/admin/categories${editing ? `/${editing.id}` : ''}`, {
        method: editing ? 'PATCH' : 'POST',
        body: { ...values, parent_id: values.parent_id ?? null },
      })
      message.success('Đã lưu danh mục')
      setModalOpen(false)
      remote.reload()
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = (record: CategoryRecord) => {
    const hasChild = localCategories.some((c) => c.parent_id === record.id)
    if (hasChild) {
      message.error(`Không thể xóa danh mục "${record.name}" vì đang chứa danh mục con.`)
      return
    }
    modal.confirm({
      title: `Xóa danh mục "${record.name}"?`,
      content: 'Danh mục đang chứa demo sẽ không thể xóa. Thao tác này không thể hoàn tác.',
      okText: 'Xóa danh mục',
      cancelText: 'Hủy',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await apiRequest(`/admin/categories/${record.id}`, { method: 'DELETE' })
          message.success(`Đã xóa danh mục ${record.name}`)
          remote.reload()
        } catch (error) {
          message.error(errorMessage(error))
          throw error
        }
      },
    })
  }

  // Max 2 levels: only root categories can be selected as parent
  const rootOptions = localCategories
    .filter((c) => c.parent_id === null && (!editing || c.id !== editing.id))
    .map((c) => ({ value: c.id, label: c.name }))

  const sortableIds = filteredCategories.map((c) => c.id)

  return (
    <div className="w-full">
      {/* Header Row - No subtitle description */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[20px] sm:text-[22px] leading-[28px] font-semibold text-[#161616] tracking-[-0.01em]">
          Quản lý Danh mục
        </h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
          <span className="hidden sm:inline">Thêm danh mục</span>
          <span className="sm:hidden">Thêm</span>
        </Button>
      </div>

      {remote.error && (
        <Alert
          type="warning"
          showIcon
          message={remote.error}
          action={
            <Button size="small" icon={<ReloadOutlined />} onClick={remote.reload}>
              Tải lại
            </Button>
          }
          className="!mt-4"
        />
      )}

      {/* Mobile Search */}
      <div className="mt-4 flex items-center gap-2 md:hidden">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          prefix={<SearchOutlined className="text-[#58636B]" />}
          placeholder="Tìm tên danh mục hoặc slug..."
          allowClear
          className="flex-1"
        />
      </div>

      {/* Desktop Table Card - Dedicated DndContext */}
      <DndContext
        id="categories-desktop-dnd"
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart('desktop')}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className="hidden md:block mt-5 bg-white rounded-[8px] border border-[#E8ECEE] overflow-hidden">
          {/* Single-Row Toolbar */}
          <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-[#E8ECEE]">
            <span className="text-[13px] font-medium text-[#58636B]">
              {localCategories.length} danh mục ({rootCount} cấp 1 · {childCount} cấp 2)
            </span>

            <div className="flex flex-wrap items-center gap-2.5">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                prefix={<SearchOutlined className="text-[#58636B]" />}
                placeholder="Tìm tên danh mục hoặc slug..."
                allowClear
                className="!w-[250px]"
              />
              <Select
                value={visibilityFilter}
                onChange={setVisibilityFilter}
                className="!w-[156px]"
                options={[
                  { value: 'all', label: 'Hiển thị: Tất cả' },
                  { value: 'visible', label: 'Đang hiển thị' },
                  { value: 'hidden', label: 'Đang ẩn' },
                ]}
              />
              {hasActiveFilter && (
                <Button
                  type="link"
                  size="small"
                  onClick={() => {
                    setSearch('')
                    setVisibilityFilter('all')
                  }}
                >
                  Đặt lại
                </Button>
              )}
            </div>
          </div>

          {remote.loading ? (
            <div className="p-6">
              <Skeleton active paragraph={{ rows: 5 }} />
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="py-16 px-6 flex flex-col items-center justify-center text-center">
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  <span className="text-[14px] text-[#58636B]">
                    {hasActiveFilter
                      ? 'Không có danh mục phù hợp bộ lọc'
                      : 'Chưa có danh mục nào trong hệ thống'}
                  </span>
                }
              >
                <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
                  Thêm danh mục
                </Button>
              </Empty>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse">
                <thead>
                  <tr className="h-[42px] bg-[#F8F9FA] border-b border-[#E8ECEE] text-[12px] font-semibold text-[#58636B]">
                    <th className="w-[44px] pl-3 pr-1" aria-label="Sắp xếp" />
                    <th className="text-left pl-2 pr-3 font-semibold w-[36%]">Tên danh mục</th>
                    <th className="text-left px-3 font-semibold w-[22%]">Danh mục cha</th>
                    <th className="text-center px-3 font-semibold w-[11%]">Thứ tự</th>
                    <th className="text-left px-3 font-semibold w-[14%]">Hiển thị</th>
                    <th className="text-right pl-3 pr-4 font-semibold w-[13%]">Thao tác</th>
                  </tr>
                </thead>
                <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
                  <tbody className="divide-y divide-[#E8ECEE]">
                    {filteredCategories.map((cat, idx) => {
                      const groupSize = siblingCountByParent.get(cat.parent_id) ?? 0
                      const rowDisabled = hasActiveFilter || reordering || groupSize < 2
                      const tip = hasActiveFilter
                        ? 'Xóa bộ lọc để kéo thả thứ tự'
                        : 'Cần ít nhất 2 danh mục cùng cấp để sắp xếp'
                      return (
                        <SortableCategoryRow
                          key={cat.id}
                          cat={cat}
                          parentName={cat.parent_id ? parentMap.get(cat.parent_id) ?? null : null}
                          dragDisabled={rowDisabled}
                          disabledTip={tip}
                          dropPosition={getDropPosition('desktop', cat.id, idx)}
                          onEdit={openEditModal}
                          onDelete={confirmDelete}
                        />
                      )
                    })}
                  </tbody>
                </SortableContext>
              </table>
            </div>
          )}

          {localCategories.length > 0 && (
            <div className="px-4 py-3 bg-[#F8F9FA] border-t border-[#E8ECEE] flex items-center gap-1.5 text-[12.5px] text-[#58636B]">
              <InfoCircleOutlined className="text-[13px]" />
              <span>
                {reordering
                  ? 'Đang lưu thứ tự danh mục...'
                  : hasActiveFilter
                    ? 'Đang lọc dữ liệu · Xóa bộ lọc để kéo thả sắp xếp thứ tự.'
                    : 'Danh mục cấp 1 kéo thả cùng cấp 1; danh mục con chỉ đổi thứ tự trong cùng danh mục cha.'}
              </span>
            </div>
          )}
        </div>

        <DragOverlay dropAnimation={null}>
          {activeDrag?.scope === 'desktop' ? dragOverlayContent : null}
        </DragOverlay>
      </DndContext>

      {/* Mobile Cards List - Dedicated DndContext */}
      <DndContext
        id="categories-mobile-dnd"
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart('mobile')}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className="md:hidden mt-3 flex flex-col gap-2.5">
          {localCategories.length > 1 && (
            <div className="px-3 py-2 rounded-[6px] bg-white border border-[#E8ECEE] flex items-center gap-2 text-[11.5px] text-[#58636B]">
              <InfoCircleOutlined className="text-[13px] shrink-0" />
              <span>
                {hasActiveFilter
                  ? 'Xóa bộ lọc để kéo thả thứ tự.'
                  : 'Giữ biểu tượng 6 chấm để đổi thứ tự trong cùng cấp.'}
              </span>
            </div>
          )}

          {remote.loading ? (
            <div className="bg-white rounded-[8px] border border-[#E8ECEE] p-4">
              <Skeleton active paragraph={{ rows: 4 }} />
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="bg-white rounded-[8px] border border-[#E8ECEE] py-12 px-4 text-center">
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  <span className="text-[13.5px] text-[#58636B]">
                    Không có danh mục phù hợp
                  </span>
                }
              />
            </div>
          ) : (
            <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
              {filteredCategories.map((cat, idx) => {
                const groupSize = siblingCountByParent.get(cat.parent_id) ?? 0
                const rowDisabled = hasActiveFilter || reordering || groupSize < 2
                const tip = hasActiveFilter
                  ? 'Xóa bộ lọc để kéo thả thứ tự'
                  : 'Cần ít nhất 2 danh mục cùng cấp để sắp xếp'
                return (
                  <SortableMobileCategoryCard
                    key={cat.id}
                    cat={cat}
                    parentName={cat.parent_id ? parentMap.get(cat.parent_id) ?? null : null}
                    dragDisabled={rowDisabled}
                    disabledTip={tip}
                    dropPosition={getDropPosition('mobile', cat.id, idx)}
                    onEdit={openEditModal}
                    onDelete={confirmDelete}
                  />
                )
              })}
            </SortableContext>
          )}
        </div>

        <DragOverlay dropAnimation={null}>
          {activeDrag?.scope === 'mobile' ? dragOverlayContent : null}
        </DragOverlay>
      </DndContext>

      {/* Create / Edit Modal */}
      <Modal
        title={editing ? `Chỉnh sửa danh mục - ${editing.name}` : 'Thêm danh mục mới'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={saving}
        okText="Lưu danh mục"
        cancelText="Hủy"
        width={580}
        centered
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          className="!mt-4"
          requiredMark={(label, { required }) => (
            <span className="text-[13px] font-medium text-[#161616]">
              {label}
              {required && <span className="text-[#DD3333] ml-0.5">*</span>}
            </span>
          )}
        >
          <Form.Item
            name="name"
            label="Tên danh mục"
            rules={[{ required: true, message: 'Vui lòng nhập tên danh mục' }]}
          >
            <Input
              placeholder="Ví dụ: Sản xuất, Kho..."
              onChange={(e) => {
                if (!editing) {
                  form.setFieldValue('slug', toSlug(e.target.value))
                }
              }}
            />
          </Form.Item>

          <Form.Item
            name="slug"
            label="Slug"
            rules={[{ required: true, message: 'Vui lòng nhập slug' }]}
          >
            <Input placeholder="san-xuat" />
          </Form.Item>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-x-3.5">
            <Form.Item name="parent_id" label="Danh mục cha (tối đa 2 cấp)">
              <Select allowClear placeholder="Không có (danh mục gốc)" options={rootOptions} />
            </Form.Item>

            <Form.Item name="sort_order" label="Thứ tự hiển thị">
              <InputNumber min={1} className="!w-full" />
            </Form.Item>
          </div>

          <div className="h-[40px] px-3 rounded-[6px] bg-white border border-[#E8ECEE] flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#161616]">
              Hiển thị trên Public
            </span>
            <Form.Item name="is_active" valuePropName="checked" noStyle>
              <Switch />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </div>
  )
}
