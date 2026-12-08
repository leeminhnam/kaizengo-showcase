'use client'

import {
  ApiOutlined,
  DeleteOutlined,
  EditOutlined,
  FilterOutlined,
  InfoCircleOutlined,
  PictureOutlined,
  PlusOutlined,
  RadarChartOutlined,
  ReloadOutlined,
  SearchOutlined,
  UploadOutlined,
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
  AutoComplete,
  Button,
  Drawer,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Pagination,
  Segmented,
  Select,
  Skeleton,
  Switch,
  Tooltip,
} from 'antd'
import { useEffect, useRef, useState } from 'react'
import { DragHandle, DropIndicator, useAdminDndSensors } from '@/components/admin/AdminDnd'
import { apiRequest, errorMessage, type Envelope, type Page } from '@/services/apiClient'
import { useApi } from '@/services/useApi'
import type {
  CategoryRecord,
  ConnectionStatus,
  DemoContentType,
  DemoRecord,
} from '@/types/admin'

interface DiscoveredTarget {
  url: string
  host: string
  port: number
  status_code: number
  title?: string
}

interface DiscoverResponse {
  items: DiscoveredTarget[]
  strict_env: boolean
  scanned_hosts: number
  ports: number[]
}

interface DemoFormValues {
  name: string
  slug: string
  category_id: number
  description: string
  thumbnail_url: string
  type: DemoContentType
  source_url: string
  sort_order: number
  is_active: boolean
  target_url?: string
  health_check_path?: string
  proxy_timeout?: number
}

interface HealthCheckResponse {
  connection_status: ConnectionStatus
  last_checked_at?: string | null
  http_status?: number | null
  status_code?: number
  reason_code?: string
  latency_ms?: number
  message?: string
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

function parseTargetUrl(raw?: string): { host: string; port: string } {
  if (!raw?.trim()) return { host: '', port: '' }
  try {
    const u = new URL(raw.trim())
    return { host: u.hostname, port: u.port }
  } catch {
    return { host: '', port: '' }
  }
}

function composeTargetUrl(currentRaw: string | undefined, host: string, port: string): string {
  const cleanHost = host.trim()
  const cleanPort = port.trim()
  if (!cleanHost) return currentRaw ?? ''
  let protocol = 'http:'
  let rest = ''
  if (currentRaw?.trim()) {
    try {
      const existing = new URL(currentRaw.trim())
      protocol = existing.protocol || 'http:'
      rest = `${existing.pathname === '/' ? '' : existing.pathname}${existing.search}${existing.hash}`
    } catch {
      // Keep default http protocol when current URL is incomplete
    }
  }
  const portSegment = cleanPort ? `:${cleanPort}` : ''
  return `${protocol}//${cleanHost}${portSegment}${rest}`
}

function formatCheckedAt(iso?: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  const mo = String(d.getMonth() + 1).padStart(2, '0')
  return `${dd}/${mo} · ${hh}:${mm}`
}

function ConnectionBadge({
  type,
  status,
  lastCheckedAt,
}: {
  type: DemoContentType
  status?: ConnectionStatus
  lastCheckedAt?: string | null
}) {
  if (type === 'video') {
    return <span className="text-[13px] text-[#58636B]">-</span>
  }
  const checkedLabel = formatCheckedAt(lastCheckedAt)
  const tooltipText = checkedLabel
    ? `Kiểm tra lần cuối: ${checkedLabel}`
    : 'Chưa kiểm tra kết nối'

  if (status === 'online') {
    return (
      <Tooltip title={tooltipText}>
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] bg-[#EAF7EF] border border-[#BFE5CE] text-[12px] font-medium text-[#1D6B3A] leading-[16px]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#237A43] shrink-0" />
          Trực tuyến
        </span>
      </Tooltip>
    )
  }
  if (status === 'offline') {
    return (
      <Tooltip title={tooltipText}>
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] bg-[#FDF0F0] border border-[#F3C4C4] text-[12px] font-medium text-[#B92626] leading-[16px]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#DD3333] shrink-0" />
          Ngoại tuyến
        </span>
      </Tooltip>
    )
  }
  return (
    <Tooltip title={tooltipText}>
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] bg-[#F2F4F5] border border-[#DCE1E5] text-[12px] font-medium text-[#58636B] leading-[16px]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#859099] shrink-0" />
        Chưa kiểm tra
      </span>
    </Tooltip>
  )
}

function SortableDemoRow({
  demo,
  categoryPath,
  dragDisabled,
  dropPosition,
  onEdit,
  onDelete,
}: {
  demo: DemoRecord
  categoryPath: string
  dragDisabled: boolean
  dropPosition: 'top' | 'bottom' | null
  onEdit: (record: DemoRecord) => void
  onDelete: (record: DemoRecord) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: demo.id,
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
      className={`h-[66px] transition-colors ${
        isDragging
          ? 'bg-[#F8F9FA] opacity-40'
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
          label={`Kéo thả đổi thứ tự ${demo.name}`}
          attributes={attributes}
          listeners={listeners}
        />
      </td>

      <td className="pl-2 pr-3 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          {demo.thumbnail_url ? (
            <img
              src={demo.thumbnail_url}
              alt={demo.name}
              className="w-[64px] h-[36px] rounded-[5px] object-cover border border-[#E8ECEE] bg-[#F0F3F3] shrink-0"
            />
          ) : (
            <div
              aria-hidden="true"
              className="w-[64px] h-[36px] rounded-[5px] border border-[#E8ECEE] bg-[#F4F6F7] flex items-center justify-center text-[#859099] shrink-0"
            >
              <PictureOutlined className="text-[15px]" />
            </div>
          )}
          <div className="min-w-0">
            <div className="text-[13.5px] leading-[18px] font-semibold text-[#161616] truncate">
              {demo.name}
            </div>
            <div className="text-[11.5px] leading-[15px] text-[#58636B] truncate">
              /{demo.slug}
            </div>
          </div>
        </div>
      </td>

      <td className="px-3 py-2.5 text-[13px] text-[#2D3339]">{categoryPath}</td>

      <td className="px-3 py-2.5">
        {demo.type === 'video' ? (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] bg-[#EDF4FC] border border-[#C5DDF7] text-[12px] font-medium text-[#1B5598] leading-[16px]">
            Video
          </span>
        ) : (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] bg-[#F2F4F5] border border-[#DCE1E5] text-[12px] font-medium text-[#2D3339] leading-[16px]">
            Website
          </span>
        )}
      </td>

      <td className="px-3 py-2.5">
        <ConnectionBadge
          type={demo.type}
          status={demo.config?.connection_status}
          lastCheckedAt={demo.config?.last_checked_at}
        />
      </td>

      <td className="px-3 py-2.5">
        {demo.is_active ? (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] bg-[#EAF7EF] border border-[#BFE5CE] text-[12px] font-medium text-[#1D6B3A] leading-[16px]">
            Hiển thị
          </span>
        ) : (
          <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] bg-[#F2F4F5] border border-[#DCE1E5] text-[12px] font-medium text-[#58636B] leading-[16px]">
            Ẩn
          </span>
        )}
      </td>

      <td className="px-3 py-2.5 text-center text-[13px] font-medium text-[#2D3339] tabular-nums">
        {demo.sort_order}
      </td>

      <td className="pl-3 pr-4 py-2.5">
        <div className="flex items-center justify-end gap-1.5">
          <Tooltip title="Chỉnh sửa">
            <button
              type="button"
              onClick={() => onEdit(demo)}
              aria-label={`Sửa ${demo.name}`}
              className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] border border-[#E8ECEE] bg-white text-[#2D3339] hover:border-[#58636B] hover:text-[#161616] transition-colors cursor-pointer"
            >
              <EditOutlined className="text-[14px]" />
            </button>
          </Tooltip>
          <Tooltip title="Xóa demo">
            <button
              type="button"
              onClick={() => onDelete(demo)}
              aria-label={`Xóa ${demo.name}`}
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

function SortableMobileDemoCard({
  demo,
  categoryPath,
  dragDisabled,
  dropPosition,
  onEdit,
  onDelete,
}: {
  demo: DemoRecord
  categoryPath: string
  dragDisabled: boolean
  dropPosition: 'top' | 'bottom' | null
  onEdit: (record: DemoRecord) => void
  onDelete: (record: DemoRecord) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: demo.id,
    disabled: dragDisabled,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div ref={setNodeRef} style={style} className="relative">
      {dropPosition === 'top' && (
        <div className="mb-2">
          <DropIndicator />
        </div>
      )}
      <div
        className={`rounded-[8px] border p-3 flex items-start gap-2.5 transition-colors ${
          isDragging
            ? 'bg-[#F8F9FA] border-dashed border-[#D9DEDF] opacity-40'
            : 'bg-white border-[#E8ECEE]'
        }`}
      >
        <div className="pt-1 shrink-0">
          <DragHandle
            disabled={dragDisabled}
            label={`Kéo thả đổi thứ tự ${demo.name}`}
            attributes={attributes}
            listeners={listeners}
          />
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-2.5">
          <div className="flex items-center gap-2.5">
            {demo.thumbnail_url ? (
              <img
                src={demo.thumbnail_url}
                alt={demo.name}
                className="w-[68px] h-[40px] rounded-[5px] object-cover border border-[#E8ECEE] bg-[#F0F3F3] shrink-0"
              />
            ) : (
              <div
                aria-hidden="true"
                className="w-[68px] h-[40px] rounded-[5px] border border-[#E8ECEE] bg-[#F4F6F7] flex items-center justify-center text-[#859099] shrink-0"
              >
                <PictureOutlined className="text-[15px]" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-[14px] leading-[19px] font-semibold text-[#161616] truncate">
                {demo.name}
              </div>
              <div className="text-[11.5px] leading-[16px] text-[#58636B] truncate">
                /{demo.slug}
              </div>
              <div className="text-[12px] leading-[16px] text-[#2D3339] truncate">
                {categoryPath} · #{demo.sort_order}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {demo.type === 'video' ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] bg-[#EDF4FC] border border-[#C5DDF7] text-[11.5px] font-medium text-[#1B5598]">
                  Video
                </span>
              ) : (
                <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] bg-[#F2F4F5] border border-[#DCE1E5] text-[11.5px] font-medium text-[#2D3339]">
                  Website
                </span>
              )}

              {demo.type === 'web' && (
                <ConnectionBadge
                  type={demo.type}
                  status={demo.config?.connection_status}
                  lastCheckedAt={demo.config?.last_checked_at}
                />
              )}

              {demo.is_active ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] bg-[#EAF7EF] border border-[#BFE5CE] text-[11.5px] font-medium text-[#1D6B3A]">
                  Hiển thị
                </span>
              ) : (
                <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] bg-[#F2F4F5] border border-[#DCE1E5] text-[11.5px] font-medium text-[#58636B]">
                  Ẩn
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onEdit(demo)}
                aria-label={`Sửa ${demo.name}`}
                className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] border border-[#E8ECEE] bg-white text-[#2D3339] cursor-pointer"
              >
                <EditOutlined className="text-[14px]" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(demo)}
                aria-label={`Xóa ${demo.name}`}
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

export function DemosManager() {
  const { message, modal } = AntdApp.useApp()
  const sensors = useAdminDndSensors()
  const [page, setPage] = useState(1)
  const [saving, setSaving] = useState(false)
  const [reordering, setReordering] = useState(false)
  const [testingConn, setTestingConn] = useState(false)
  const [mediaBusy, setMediaBusy] = useState(false)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [visibilityFilter, setVisibilityFilter] = useState<string>('all')
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)

  const [localDemos, setLocalDemos] = useState<DemoRecord[]>([])
  const [activeDrag, setActiveDrag] = useState<{ id: number; scope: 'desktop' | 'mobile' } | null>(null)
  const [overId, setOverId] = useState<number | null>(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<DemoRecord | null>(null)
  const [helperHost, setHelperHost] = useState('')
  const [helperPort, setHelperPort] = useState('')
  const [scanCidr, setScanCidr] = useState('192.168.1.0/24')
  const [scanPorts, setScanPorts] = useState('80, 3000, 5173, 8080')
  const [scanningLan, setScanningLan] = useState(false)
  const [discoveredTargets, setDiscoveredTargets] = useState<DiscoveredTarget[]>([])
  const [scanSummary, setScanSummary] = useState('')
  const [scanError, setScanError] = useState('')
  const [connResult, setConnResult] = useState<{
    status: 'success' | 'error'
    text: string
  } | null>(null)
  const [thumbError, setThumbError] = useState('')
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [form] = Form.useForm<DemoFormValues>()

  const watchedType = Form.useWatch('type', form) ?? 'web'
  const watchedThumb = Form.useWatch('thumbnail_url', form) ?? ''
  const watchedTargetUrl = Form.useWatch('target_url', form) ?? ''

  const categoryRemote = useApi<Envelope<CategoryRecord[]>>('/admin/categories')
  const categories = categoryRemote.data?.data ?? []

  const query = new URLSearchParams({ page: String(page), page_size: '20' })
  if (search.trim()) query.set('q', search.trim())
  if (typeFilter !== 'all') query.set('type', typeFilter)
  if (categoryFilter !== 'all') query.set('category_id', categoryFilter)
  if (visibilityFilter !== 'all') query.set('is_active', String(visibilityFilter === 'visible'))

  const remote = useApi<Page<DemoRecord>>(`/admin/demos?${query}`)
  const total = remote.data?.meta.total ?? 0

  useEffect(() => {
    setLocalDemos(remote.data?.data ?? [])
  }, [remote.data])

  const categoryById = new Map(categories.map((c) => [c.id, c]))
  const getCategoryPath = (categoryId: number) => {
    const cat = categoryById.get(categoryId)
    if (!cat) return '-'
    if (cat.parent_id !== null) {
      const parent = categoryById.get(cat.parent_id)
      if (parent) return `${parent.name} / ${cat.name}`
    }
    return cat.name
  }

  const hasActiveFilter =
    Boolean(search.trim()) ||
    typeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    visibilityFilter !== 'all'

  const dragDisabled = hasActiveFilter || reordering || localDemos.length < 2

  const resetFilters = () => {
    setSearch('')
    setTypeFilter('all')
    setCategoryFilter('all')
    setVisibilityFilter('all')
    setPage(1)
  }

  useEffect(() => {
    setPage(1)
  }, [search, typeFilter, categoryFilter, visibilityFilter])

  useEffect(() => {
    if (!modalOpen) return
    form.resetFields()
    setThumbError('')
    setScanError('')
    setScanSummary('')
    if (editing) {
      const targetUrl = editing.config?.target_url ?? ''
      const parsed = parseTargetUrl(targetUrl)
      setHelperHost(parsed.host)
      setHelperPort(parsed.port)
      if (editing.type === 'web' && editing.config?.connection_status === 'online') {
        const ts = formatCheckedAt(editing.config.last_checked_at)
        setConnResult({
          status: 'success',
          text: ts ? `Kết nối thành công · Kiểm tra lúc ${ts}` : 'Kết nối thành công',
        })
      } else if (editing.type === 'web' && editing.config?.connection_status === 'offline') {
        const ts = formatCheckedAt(editing.config.last_checked_at)
        setConnResult({
          status: 'error',
          text: ts
            ? `Không thể kết nối máy chủ nội bộ · Kiểm tra lúc ${ts}`
            : 'Không thể kết nối máy chủ nội bộ',
        })
      } else {
        setConnResult(null)
      }
      form.setFieldsValue({
        name: editing.name,
        slug: editing.slug,
        category_id: editing.category_id,
        description: editing.description,
        thumbnail_url: editing.thumbnail_url ?? '',
        type: editing.type,
        source_url: editing.source_url ?? '',
        sort_order: editing.sort_order,
        is_active: editing.is_active,
        target_url: targetUrl,
        health_check_path: editing.config?.health_check_path || '/health',
        proxy_timeout: editing.config?.proxy_timeout ?? 30,
      })
    } else {
      setHelperHost('')
      setHelperPort('')
      setConnResult(null)
      form.setFieldsValue({
        type: 'web',
        category_id: categories[0]?.id,
        thumbnail_url: '',
        sort_order: total + 1,
        is_active: true,
        health_check_path: '/health',
        proxy_timeout: 30,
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

    const oldIndex = localDemos.findIndex((item) => item.id === Number(active.id))
    const newIndex = localDemos.findIndex((item) => item.id === Number(over.id))
    if (oldIndex < 0 || newIndex < 0) return

    const previous = localDemos
    const reordered = arrayMove(localDemos, oldIndex, newIndex)
    const baseOrder = page === 1 ? 1 : Math.max((page - 1) * 20 + 1, previous[0]?.sort_order ?? 1)
    const updated = reordered.map((item, idx) => ({
      ...item,
      sort_order: baseOrder + idx,
    }))

    // Optimistic UI update before persisting changed rows
    setLocalDemos(updated)

    const changed = updated.filter((item) => {
      const prev = previous.find((p) => p.id === item.id)
      return prev && prev.sort_order !== item.sort_order
    })
    if (changed.length === 0) return

    setReordering(true)
    try {
      // shortcut: sequential PATCH per changed row until a bulk reorder endpoint is approved in api-contract.md
      for (const item of changed) {
        await apiRequest(`/admin/demos/${item.id}`, {
          method: 'PATCH',
          body: { sort_order: item.sort_order },
        })
      }
      message.success('Đã cập nhật thứ tự hiển thị')
      remote.reload()
    } catch (error) {
      setLocalDemos(previous)
      message.error(`Không thể lưu thứ tự: ${errorMessage(error)}`)
    } finally {
      setReordering(false)
    }
  }

  const activeId = activeDrag?.id ?? null
  const activeDemo = activeId !== null ? localDemos.find((d) => d.id === activeId) ?? null : null
  const activeIndex = activeId !== null ? localDemos.findIndex((d) => d.id === activeId) : -1
  const overIndex = overId !== null ? localDemos.findIndex((d) => d.id === overId) : -1
  const baseOrderPreview =
    page === 1 ? 1 : Math.max((page - 1) * 20 + 1, localDemos[0]?.sort_order ?? 1)
  const targetOrderPreview = overIndex >= 0 ? baseOrderPreview + overIndex : null

  const getDropPosition = (
    scope: 'desktop' | 'mobile',
    rowId: number,
    idx: number
  ): 'top' | 'bottom' | null => {
    if (
      activeDrag?.scope !== scope ||
      activeId === null ||
      overId === null ||
      activeId === overId ||
      rowId !== overId
    ) {
      return null
    }
    return idx < activeIndex ? 'top' : 'bottom'
  }

  const dragOverlayContent = activeDemo ? (
    <div className="w-full rounded-[8px] border border-[#DD3333] bg-white shadow-[0_12px_28px_rgba(22,22,22,0.16)] px-3.5 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <DragHandle active label="Đang kéo" />
        {activeDemo.thumbnail_url ? (
          <img
            src={activeDemo.thumbnail_url}
            alt={activeDemo.name}
            className="w-[60px] h-[34px] rounded-[5px] object-cover border border-[#E8ECEE] shrink-0"
          />
        ) : (
          <div className="w-[60px] h-[34px] rounded-[5px] border border-[#E8ECEE] bg-[#F4F6F7] flex items-center justify-center text-[#859099] shrink-0">
            <PictureOutlined className="text-[15px]" />
          </div>
        )}
        <div className="min-w-0">
          <div className="text-[13.5px] font-semibold text-[#161616] truncate">
            {activeDemo.name}
          </div>
          <div className="text-[11.5px] text-[#58636B] truncate">
            /{activeDemo.slug} · {getCategoryPath(activeDemo.category_id)}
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

  const openEditModal = (record: DemoRecord) => {
    setEditing(record)
    setModalOpen(true)
  }

  const handleSave = async () => {
    const values = await form.validateFields()
    setSaving(true)
    try {
      const saved = await apiRequest<Envelope<DemoRecord>>(
        `/admin/demos${editing ? `/${editing.id}` : ''}`,
        {
          method: editing ? 'PATCH' : 'POST',
          body: {
            name: values.name,
            slug: values.slug,
            category_id: values.category_id,
            description: values.description || '',
            thumbnail_url: values.thumbnail_url?.trim() || null,
            type: values.type,
            sort_order: values.sort_order,
            is_active: values.is_active,
            source_url: values.type === 'video' ? values.source_url : null,
            config:
              values.type === 'web'
                ? {
                    target_url: values.target_url,
                    health_check_path: values.health_check_path || '/health',
                    proxy_timeout: values.proxy_timeout ?? 30,
                  }
                : null,
          },
        }
      )
      const demo = saved.data
      setModalOpen(false)
      remote.reload()
      if (!demo.thumbnail_url) {
        message.info(`Đã lưu demo ${demo.name}, đang tự động tạo thumbnail...`)
        void apiRequest<Envelope<DemoRecord>>(`/admin/demos/${demo.id}/thumbnail/generate`, {
          method: 'POST',
        })
          .then(() => {
            message.success(`Đã tự động tạo thumbnail cho ${demo.name}`)
            remote.reload()
          })
          .catch((error) => {
            message.warning(
              `Đã lưu demo nhưng chưa tạo được thumbnail cho ${demo.name}: ${errorMessage(error)}`
            )
          })
      } else {
        message.success(`Đã lưu thay đổi demo ${demo.name}`)
      }
    } catch (error) {
      message.error(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = (record: DemoRecord) => {
    modal.confirm({
      title: `Xóa demo "${record.name}"?`,
      content:
        'Thao tác này sẽ xóa demo khỏi danh sách Public cùng cấu hình reverse proxy liên quan và không thể hoàn tác.',
      okText: 'Xóa demo',
      cancelText: 'Hủy',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await apiRequest(`/admin/demos/${record.id}`, { method: 'DELETE' })
          message.success(`Đã xóa demo ${record.name}`)
          remote.reload()
        } catch (error) {
          message.error(errorMessage(error))
          throw error
        }
      },
    })
  }

  const handleScanLan = async () => {
    setScanError('')
    setScanSummary('')
    const rawTokens = scanPorts
      .split(/[,\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
    const ports: number[] = []
    for (const token of rawTokens) {
      const parsed = Number(token)
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
        setScanError(`Cổng không hợp lệ: "${token}"`)
        return
      }
      ports.push(parsed)
    }
    setScanningLan(true)
    try {
      const result = await apiRequest<Envelope<DiscoverResponse>>('/admin/demos/discover', {
        method: 'POST',
        body: { cidr: scanCidr.trim(), ports },
      })
      const data = result.data
      setDiscoveredTargets(data.items)
      if (data.items.length > 0) {
        setScanSummary(
          `Tìm thấy ${data.items.length} trang web. Chọn nhanh ở ô Target URL bên dưới.`
        )
        message.success(`Tìm thấy ${data.items.length} trang web`)
      } else {
        setScanSummary('Không tìm thấy trang web nào trong dải đã quét.')
      }
    } catch (error) {
      const msg = errorMessage(error)
      setScanError(msg)
      message.error(msg)
    } finally {
      setScanningLan(false)
    }
  }

  const handleTestConnection = async () => {
    const targetUrl = String(form.getFieldValue('target_url') ?? '').trim()
    if (!targetUrl) {
      message.info('Vui lòng nhập Target URL trước khi kiểm tra kết nối.')
      return
    }
    const healthPath = String(form.getFieldValue('health_check_path') ?? '').trim() || '/'
    const timeout = Number(form.getFieldValue('proxy_timeout') ?? 30) || 30
    const useSaved =
      Boolean(editing) &&
      editing?.type === 'web' &&
      editing.config?.target_url === targetUrl &&
      (editing.config.health_check_path || '/health') === healthPath &&
      (editing.config.proxy_timeout ?? 30) === timeout

    setTestingConn(true)
    try {
      const result = useSaved
        ? await apiRequest<Envelope<HealthCheckResponse>>(
            `/admin/demos/${editing!.id}/health-check`,
            { method: 'POST' }
          )
        : await apiRequest<Envelope<HealthCheckResponse>>('/admin/demos/health-check', {
            method: 'POST',
            body: {
              target_url: targetUrl,
              health_check_path: healthPath,
              proxy_timeout: timeout,
            },
          })
      const data = result.data
      const ts = formatCheckedAt(data.last_checked_at)
      const httpStatus = data.http_status ?? data.status_code
      if (data.connection_status === 'online') {
        const parts = ['Kết nối thành công']
        if (httpStatus) parts.push(`HTTP ${httpStatus}`)
        if (data.latency_ms != null) parts.push(`${data.latency_ms}ms`)
        if (ts) parts.push(`Kiểm tra lúc ${ts}`)
        setConnResult({ status: 'success', text: parts.join(' · ') })
      } else {
        const parts = [data.message || 'Không thể kết nối máy chủ nội bộ.']
        if (httpStatus) parts.push(`HTTP ${httpStatus}`)
        setConnResult({ status: 'error', text: parts.join(' · ') })
      }
      if (useSaved) remote.reload()
    } catch (error) {
      setConnResult({ status: 'error', text: errorMessage(error) })
    } finally {
      setTestingConn(false)
    }
  }

  const handleUploadThumbnail = async (file: File) => {
    if (!editing) {
      setThumbError('Lưu demo trước khi tải ảnh tùy chỉnh lên MinIO.')
      return
    }
    setMediaBusy(true)
    setThumbError('')
    try {
      const body = new FormData()
      body.append('file', file)
      const result = await apiRequest<Envelope<DemoRecord>>(
        `/admin/demos/${editing.id}/thumbnail`,
        { method: 'POST', body }
      )
      form.setFieldValue('thumbnail_url', result.data.thumbnail_url ?? '')
      message.success('Đã cập nhật ảnh đại diện')
      remote.reload()
    } catch (error) {
      setThumbError(`${errorMessage(error)} Đã giữ nguyên ảnh hiện có.`)
    } finally {
      setMediaBusy(false)
    }
  }

  const handleGenerateThumbnail = async () => {
    if (!editing) {
      setThumbError('Lưu demo trước khi tự tạo ảnh đại diện.')
      return
    }
    setMediaBusy(true)
    setThumbError('')
    try {
      const result = await apiRequest<Envelope<DemoRecord>>(
        `/admin/demos/${editing.id}/thumbnail/generate`,
        { method: 'POST' }
      )
      form.setFieldValue('thumbnail_url', result.data.thumbnail_url ?? '')
      message.success('Đã tự tạo ảnh đại diện')
      remote.reload()
    } catch (error) {
      setThumbError(`${errorMessage(error)} Đã giữ nguyên ảnh hiện có.`)
    } finally {
      setMediaBusy(false)
    }
  }

  const rangeStart = total === 0 ? 0 : (page - 1) * 20 + 1
  const rangeEnd = Math.min(page * 20, total)
  const activeMobileFiltersCount =
    (categoryFilter !== 'all' ? 1 : 0) + (visibilityFilter !== 'all' ? 1 : 0)
  const sortableIds = localDemos.map((d) => d.id)

  return (
    <div className="w-full">
      {/* Page Header Row - No subtitle description */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[20px] sm:text-[22px] leading-[28px] font-semibold text-[#161616] tracking-[-0.01em]">
          Quản lý Demo
        </h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
          <span className="hidden sm:inline">Thêm demo</span>
          <span className="sm:hidden">Thêm</span>
        </Button>
      </div>

      {/* Load Error Notice */}
      {(remote.error || categoryRemote.error) && (
        <Alert
          type="warning"
          showIcon
          message={remote.error || categoryRemote.error}
          action={
            <Button
              size="small"
              icon={<ReloadOutlined />}
              onClick={() => {
                remote.reload()
                categoryRemote.reload()
              }}
            >
              Tải lại
            </Button>
          }
          className="!mt-4"
        />
      )}

      {/* Mobile Search + Filter + Segmented */}
      <div className="mt-4 flex flex-col gap-3 md:hidden">
        <div className="flex items-center gap-2">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            prefix={<SearchOutlined className="text-[#58636B]" />}
            placeholder="Tìm tên hoặc slug..."
            allowClear
            className="flex-1"
          />
          <Button icon={<FilterOutlined />} onClick={() => setMobileFilterOpen(true)}>
            Lọc{activeMobileFiltersCount > 0 ? ` (${activeMobileFiltersCount})` : ''}
          </Button>
        </div>

        <Segmented
          block
          value={typeFilter}
          onChange={(val) => setTypeFilter(String(val))}
          options={[
            { label: 'Tất cả', value: 'all' },
            { label: 'Website', value: 'web' },
            { label: 'Video', value: 'video' },
          ]}
        />
      </div>

      {/* Desktop Table Card - Dedicated DndContext so hidden Mobile nodes never overwrite rects */}
      <DndContext
        id="demos-desktop-dnd"
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart('desktop')}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className="hidden md:block mt-5 bg-white rounded-[8px] border border-[#E8ECEE] overflow-hidden">
          {/* Integrated Single-Row Toolbar */}
          <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-[#E8ECEE]">
            <Segmented
              value={typeFilter}
              onChange={(val) => setTypeFilter(String(val))}
              options={[
                { label: 'Tất cả', value: 'all' },
                { label: 'Website', value: 'web' },
                { label: 'Video', value: 'video' },
              ]}
            />

            <div className="flex flex-wrap items-center gap-2.5">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                prefix={<SearchOutlined className="text-[#58636B]" />}
                placeholder="Tìm tên hoặc slug..."
                allowClear
                className="!w-[230px]"
              />

              <Select
                value={categoryFilter}
                onChange={setCategoryFilter}
                className="!w-[172px]"
                options={[
                  { value: 'all', label: 'Danh mục: Tất cả' },
                  ...categories.map((c) => ({
                    value: String(c.id),
                    label: c.parent_id ? `  ${c.name}` : c.name,
                  })),
                ]}
              />

              <Select
                value={visibilityFilter}
                onChange={setVisibilityFilter}
                className="!w-[154px]"
                options={[
                  { value: 'all', label: 'Hiển thị: Tất cả' },
                  { value: 'visible', label: 'Đang hiển thị' },
                  { value: 'hidden', label: 'Đang ẩn' },
                ]}
              />

              {hasActiveFilter && (
                <Button type="link" size="small" onClick={resetFilters}>
                  Đặt lại
                </Button>
              )}
            </div>
          </div>

          {/* Table Content */}
          {remote.loading ? (
            <div className="p-6">
              <Skeleton active paragraph={{ rows: 5 }} />
            </div>
          ) : localDemos.length === 0 ? (
            <div className="py-16 px-6 flex flex-col items-center justify-center text-center">
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  <span className="text-[14px] text-[#58636B]">
                    {hasActiveFilter
                      ? 'Chưa có demo nào phù hợp bộ lọc'
                      : 'Chưa có demo nào trong hệ thống'}
                  </span>
                }
              >
                <div className="flex items-center justify-center gap-2.5 mt-1">
                  {hasActiveFilter && <Button onClick={resetFilters}>Xóa bộ lọc</Button>}
                  <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
                    Thêm demo
                  </Button>
                </div>
              </Empty>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse">
                <thead>
                  <tr className="h-[42px] bg-[#F8F9FA] border-b border-[#E8ECEE] text-[12px] font-semibold text-[#58636B]">
                    <th className="w-[44px] pl-3 pr-1" aria-label="Sắp xếp" />
                    <th className="text-left pl-2 pr-3 font-semibold w-[28%]">Demo</th>
                    <th className="text-left px-3 font-semibold w-[19%]">Danh mục</th>
                    <th className="text-left px-3 font-semibold w-[10%]">Loại</th>
                    <th className="text-left px-3 font-semibold w-[14%]">Kết nối</th>
                    <th className="text-left px-3 font-semibold w-[10%]">Hiển thị</th>
                    <th className="text-center px-3 font-semibold w-[7%]">Thứ tự</th>
                    <th className="text-right pl-3 pr-4 font-semibold w-[9%]">Thao tác</th>
                  </tr>
                </thead>
                <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
                  <tbody className="divide-y divide-[#E8ECEE]">
                    {localDemos.map((demo, idx) => (
                      <SortableDemoRow
                        key={demo.id}
                        demo={demo}
                        categoryPath={getCategoryPath(demo.category_id)}
                        dragDisabled={dragDisabled}
                        dropPosition={getDropPosition('desktop', demo.id, idx)}
                        onEdit={openEditModal}
                        onDelete={confirmDelete}
                      />
                    ))}
                  </tbody>
                </SortableContext>
              </table>
            </div>
          )}

          {/* Footer Hint + Pagination */}
          {total > 0 && (
            <div className="px-4 py-3 bg-[#F8F9FA] border-t border-[#E8ECEE] flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] text-[#58636B]">
                <InfoCircleOutlined className="text-[13px]" />
                {reordering
                  ? 'Đang lưu thứ tự mới...'
                  : hasActiveFilter
                    ? 'Đang lọc dữ liệu · Xóa bộ lọc để kéo thả sắp xếp thứ tự.'
                    : 'Kéo biểu tượng 6 chấm để đổi thứ tự (tự động lưu khi thả).'}
              </span>

              <div className="flex items-center gap-3">
                <span className="text-[12.5px] text-[#58636B]">
                  Hiển thị {rangeStart} - {rangeEnd} / {total} demo
                </span>
                <Pagination
                  size="small"
                  current={page}
                  pageSize={20}
                  total={total}
                  onChange={setPage}
                  showSizeChanger={false}
                />
              </div>
            </div>
          )}
        </div>

        <DragOverlay dropAnimation={null}>
          {activeDrag?.scope === 'desktop' ? dragOverlayContent : null}
        </DragOverlay>
      </DndContext>

      {/* Mobile Cards List - Dedicated DndContext */}
      <DndContext
        id="demos-mobile-dnd"
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart('mobile')}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className="md:hidden mt-3 flex flex-col gap-2.5">
          {localDemos.length > 1 && (
            <div className="px-3 py-2 rounded-[6px] bg-white border border-[#E8ECEE] flex items-center gap-2 text-[11.5px] text-[#58636B]">
              <InfoCircleOutlined className="text-[13px] shrink-0" />
              <span>
                {hasActiveFilter
                  ? 'Xóa bộ lọc để kéo thả đổi thứ tự.'
                  : 'Giữ biểu tượng 6 chấm bên trái thẻ để kéo đổi thứ tự.'}
              </span>
            </div>
          )}

          {remote.loading ? (
            <div className="bg-white rounded-[8px] border border-[#E8ECEE] p-4">
              <Skeleton active paragraph={{ rows: 4 }} />
            </div>
          ) : localDemos.length === 0 ? (
            <div className="bg-white rounded-[8px] border border-[#E8ECEE] py-12 px-4 text-center">
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                  <span className="text-[13.5px] text-[#58636B]">
                    Chưa có demo nào phù hợp bộ lọc
                  </span>
                }
              >
                {hasActiveFilter && <Button onClick={resetFilters}>Xóa bộ lọc</Button>}
              </Empty>
            </div>
          ) : (
            <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
              {localDemos.map((demo, idx) => (
                <SortableMobileDemoCard
                  key={demo.id}
                  demo={demo}
                  categoryPath={getCategoryPath(demo.category_id)}
                  dragDisabled={dragDisabled}
                  dropPosition={getDropPosition('mobile', demo.id, idx)}
                  onEdit={openEditModal}
                  onDelete={confirmDelete}
                />
              ))}
            </SortableContext>
          )}

          {total > 20 && (
            <div className="flex justify-center pt-1">
              <Pagination
                size="small"
                current={page}
                pageSize={20}
                total={total}
                onChange={setPage}
                showSizeChanger={false}
              />
            </div>
          )}
        </div>

        <DragOverlay dropAnimation={null}>
          {activeDrag?.scope === 'mobile' ? dragOverlayContent : null}
        </DragOverlay>
      </DndContext>

      {/* Mobile Filter Bottom Drawer */}
      <Drawer
        title="Bộ lọc Demo"
        placement="bottom"
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        styles={{
          wrapper: {
            height: 'auto',
            maxHeight: '80vh',
            borderTopLeftRadius: 14,
            borderTopRightRadius: 14,
          },
        }}
        footer={
          <div className="flex items-center gap-2.5">
            <Button
              block
              onClick={() => {
                resetFilters()
                setMobileFilterOpen(false)
              }}
            >
              Đặt lại
            </Button>
            <Button type="primary" block onClick={() => setMobileFilterOpen(false)}>
              Áp dụng
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <div>
            <div className="text-[13px] font-medium text-[#161616] mb-1.5">Danh mục</div>
            <Select
              value={categoryFilter}
              onChange={setCategoryFilter}
              className="w-full"
              options={[
                { value: 'all', label: 'Tất cả danh mục' },
                ...categories.map((c) => ({
                  value: String(c.id),
                  label: c.parent_id ? `  ${c.name}` : c.name,
                })),
              ]}
            />
          </div>
          <div>
            <div className="text-[13px] font-medium text-[#161616] mb-1.5">
              Trạng thái hiển thị
            </div>
            <Select
              value={visibilityFilter}
              onChange={setVisibilityFilter}
              className="w-full"
              options={[
                { value: 'all', label: 'Tất cả' },
                { value: 'visible', label: 'Đang hiển thị' },
                { value: 'hidden', label: 'Đang ẩn' },
              ]}
            />
          </div>
        </div>
      </Drawer>

      {/* Modal Kiểu 2: Compact 2-Column without Nested Cards */}
      <Modal
        title={editing ? `Chỉnh sửa demo - ${editing.name}` : 'Thêm demo mới'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={saving}
        okText="Lưu demo"
        cancelText="Hủy"
        width={1040}
        centered
        destroyOnHidden
        styles={{
          header: {
            marginBottom: 0,
            padding: '16px 24px',
            borderBottom: '1px solid #E8ECEE',
          },
          body: {
            padding: 0,
          },
          footer: {
            marginTop: 0,
            padding: '14px 24px',
            borderTop: '1px solid #E8ECEE',
          },
        }}
      >
        <Form
          form={form}
          layout="vertical"
          requiredMark={(label, { required }) => (
            <span className="text-[13px] font-medium text-[#161616]">
              {label}
              {required && <span className="text-[#DD3333] ml-0.5">*</span>}
            </span>
          )}
        >
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px]">
            {/* Left Column: Basic Info + Source / Connection Config */}
            <div className="p-5 sm:p-6 bg-white lg:border-r lg:border-[#E8ECEE]">
              <div className="text-[14px] font-semibold text-[#161616] mb-3.5">
                Thông tin cơ bản
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3.5">
                <Form.Item
                  name="name"
                  label="Tên demo"
                  rules={[{ required: true, message: 'Vui lòng nhập tên demo' }]}
                  className="!mb-3.5"
                >
                  <Input
                    placeholder="MESGO"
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
                  className="!mb-3.5"
                >
                  <Input placeholder="mesgo" />
                </Form.Item>

                <Form.Item
                  name="category_id"
                  label="Danh mục"
                  rules={[{ required: true, message: 'Vui lòng chọn danh mục' }]}
                  className="!mb-3.5"
                >
                  <Select
                    placeholder="Chọn danh mục"
                    options={categories.map((c) => ({
                      value: c.id,
                      label: c.parent_id ? `  ${c.name}` : c.name,
                    }))}
                  />
                </Form.Item>

                <Form.Item
                  name="type"
                  label="Loại demo"
                  rules={[{ required: true }]}
                  className="!mb-3.5"
                >
                  <Select
                    options={[
                      { value: 'web', label: 'Website (LAN Proxy)' },
                      { value: 'video', label: 'Video (CDN)' },
                    ]}
                  />
                </Form.Item>
              </div>

              <Form.Item name="description" label="Mô tả ngắn" className="!mb-4">
                <Input.TextArea rows={2} placeholder="Mô tả ngắn gọn hiển thị trên thẻ demo..." />
              </Form.Item>

              <div className="h-px bg-[#E8ECEE] my-4" />

              {watchedType === 'web' ? (
                <div>
                  <div className="text-[14px] font-semibold text-[#161616] mb-3.5">
                    Cấu hình kết nối (demo_configs)
                  </div>

                  {/* Quét nhanh máy chủ trong LAN (hybrid: chọn hoặc nhập tay bên dưới) */}
                  <div className="rounded-[8px] border border-[#E8ECEE] bg-[#F8F9FA] p-3 mb-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-[1.2fr_1.2fr_auto] gap-2 items-end">
                      <div>
                        <label className="block text-[12px] font-medium text-[#161616] mb-1">
                          Dải mạng
                        </label>
                        <Input
                          size="small"
                          value={scanCidr}
                          placeholder="192.168.1.0/24"
                          onChange={(e) => setScanCidr(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-medium text-[#161616] mb-1">
                          Cổng cần quét
                        </label>
                        <Input
                          size="small"
                          value={scanPorts}
                          placeholder="80, 3000, 5173, 8080"
                          onChange={(e) => setScanPorts(e.target.value)}
                        />
                      </div>
                      <Button
                        size="small"
                        icon={<RadarChartOutlined />}
                        loading={scanningLan}
                        onClick={handleScanLan}
                      >
                        Quét LAN
                      </Button>
                    </div>
                    {scanError && (
                      <p className="mt-2 mb-0 text-[12px] text-[#DD3333]">{scanError}</p>
                    )}
                    {scanSummary && !scanError && (
                      <p className="mt-2 mb-0 text-[12px] text-[#2D3339]">{scanSummary}</p>
                    )}
                  </div>

                  {/* Helper IP/Port + Health Path + Timeout */}
                  <div className="grid grid-cols-2 sm:grid-cols-[1.5fr_0.7fr_0.9fr_0.7fr] gap-x-3">
                    <div className="mb-3.5">
                      <label className="block text-[13px] font-medium text-[#161616] mb-1.5">
                        IP / Hostname
                      </label>
                      <Input
                        value={helperHost}
                        placeholder="192.168.10.25"
                        onChange={(e) => {
                          const nextHost = e.target.value
                          setHelperHost(nextHost)
                          const nextUrl = composeTargetUrl(
                            form.getFieldValue('target_url'),
                            nextHost,
                            helperPort
                          )
                          form.setFieldValue('target_url', nextUrl)
                        }}
                      />
                    </div>

                    <div className="mb-3.5">
                      <label className="block text-[13px] font-medium text-[#161616] mb-1.5">
                        Port
                      </label>
                      <Input
                        value={helperPort}
                        placeholder="3000"
                        onChange={(e) => {
                          const nextPort = e.target.value.replace(/[^\d]/g, '')
                          setHelperPort(nextPort)
                          const nextUrl = composeTargetUrl(
                            form.getFieldValue('target_url'),
                            helperHost,
                            nextPort
                          )
                          form.setFieldValue('target_url', nextUrl)
                        }}
                      />
                    </div>

                    <Form.Item
                      name="health_check_path"
                      label="Health path"
                      className="!mb-3.5"
                    >
                      <Input placeholder="/health" />
                    </Form.Item>

                    <Form.Item name="proxy_timeout" label="Timeout (s)" className="!mb-3.5">
                      <InputNumber min={5} max={300} className="!w-full" />
                    </Form.Item>
                  </div>

                  {/* Target URL + Test Connection inline */}
                  <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
                    <Form.Item
                      name="target_url"
                      label="Target URL"
                      rules={[{ required: true, message: 'Vui lòng nhập Target URL' }]}
                      className="flex-1 !mb-0"
                    >
                      <AutoComplete
                        options={discoveredTargets.map((item) => ({
                          value: item.url,
                          label: (
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[12.5px] text-[#161616] truncate">
                                {item.url}
                              </span>
                              <span className="text-[11.5px] text-[#58636B] truncate">
                                {item.title || `HTTP ${item.status_code}`}
                              </span>
                            </div>
                          ),
                        }))}
                        filterOption={(inputValue, option) =>
                          String(option?.value ?? '')
                            .toLowerCase()
                            .includes(inputValue.toLowerCase())
                        }
                        onChange={(value) => {
                          const parsed = parseTargetUrl(value ?? '')
                          setHelperHost(parsed.host)
                          setHelperPort(parsed.port)
                        }}
                        onSelect={(value) => {
                          const nextUrl = String(value)
                          form.setFieldValue('target_url', nextUrl)
                          const parsed = parseTargetUrl(nextUrl)
                          setHelperHost(parsed.host)
                          setHelperPort(parsed.port)
                        }}
                      >
                        <Input placeholder="http://192.168.10.25:3000/mesgo" />
                      </AutoComplete>
                    </Form.Item>

                    <Button
                      icon={<ApiOutlined />}
                      loading={testingConn}
                      disabled={!watchedTargetUrl.trim()}
                      onClick={handleTestConnection}
                      className="shrink-0"
                    >
                      Test Connection
                    </Button>
                  </div>

                  {connResult && (
                    <Alert
                      type={connResult.status}
                      showIcon
                      message={connResult.text}
                      className="!mt-3"
                    />
                  )}
                </div>
              ) : (
                <div>
                  <div className="text-[14px] font-semibold text-[#161616] mb-3.5">
                    Nguồn phát Video (demos.source_url)
                  </div>

                  <Form.Item
                    name="source_url"
                    label="URL Video CDN"
                    rules={[{ required: true, message: 'Vui lòng nhập URL video CDN' }]}
                    className="!mb-3"
                  >
                    <Input placeholder="https://cdn.kaizengo.vn/videos/mesgo-overview.mp4" />
                  </Form.Item>

                  <Alert
                    type="info"
                    showIcon
                    message="Video phát trực tiếp từ CDN trên trình duyệt, không tạo bản ghi demo_configs."
                  />
                </div>
              )}
            </div>

            {/* Right Column: Visibility, Sort Order & Thumbnail 16:9 */}
            <div className="p-5 sm:p-6 bg-[#F8F9FA] flex flex-col gap-4">
              <div>
                <div className="text-[14px] font-semibold text-[#161616] mb-3">
                  Hiển thị & Thứ tự
                </div>

                <div className="h-[40px] px-3 rounded-[6px] bg-white border border-[#E8ECEE] flex items-center justify-between mb-3.5">
                  <span className="text-[13px] font-medium text-[#161616]">
                    Hiển thị trên Public
                  </span>
                  <Form.Item name="is_active" valuePropName="checked" noStyle>
                    <Switch />
                  </Form.Item>
                </div>

                <Form.Item name="sort_order" label="Thứ tự hiển thị" className="!mb-0">
                  <InputNumber min={1} className="!w-full" />
                </Form.Item>
              </div>

              <div className="h-px bg-[#E8ECEE]" />

              <div>
                <div className="text-[14px] font-semibold text-[#161616] mb-3">
                  Thumbnail (tỷ lệ 16:9)
                </div>

                <div className="aspect-video w-full rounded-[8px] border border-[#D9DEDF] bg-white overflow-hidden mb-3 flex items-center justify-center">
                  {watchedThumb ? (
                    <img
                      src={watchedThumb}
                      alt="Xem trước thumbnail"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Empty
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                      description={
                        <span className="text-[12px] text-[#58636B]">
                          Chưa có ảnh đại diện
                        </span>
                      }
                      className="!my-0"
                    />
                  )}
                </div>

                <Form.Item name="thumbnail_url" hidden>
                  <Input />
                </Form.Item>

                {thumbError && (
                  <Alert type="error" showIcon message={thumbError} className="!mb-3" />
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) void handleUploadThumbnail(file)
                    event.target.value = ''
                  }}
                />

                <div className="flex flex-wrap gap-2">
                  <Button
                    icon={<UploadOutlined />}
                    disabled={mediaBusy || !editing}
                    loading={mediaBusy}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Tải ảnh tùy chỉnh
                  </Button>
                  <Button disabled={mediaBusy || !editing} onClick={handleGenerateThumbnail}>
                    Dùng ảnh tự tạo
                  </Button>
                </div>

                <p className="mt-2.5 text-[11.5px] leading-[16px] text-[#58636B]">
                  Ưu tiên: Ảnh tải lên &gt; Ảnh hiện có &gt; Tự tạo &gt; Placeholder.
                </p>
              </div>
            </div>
          </div>
        </Form>
      </Modal>
    </div>
  )
}
