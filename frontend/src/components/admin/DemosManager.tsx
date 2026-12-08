'use client'

import { DeleteOutlined, EditOutlined } from '@ant-design/icons'
import {
  App as AntdApp,
  Divider,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Radio,
  Select,
  Switch,
} from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { Button, Card } from '@/components/ui'
import { INITIAL_CATEGORIES, INITIAL_DEMOS } from '@/data/adminMock'
import type { DemoContentType, DemoRecord } from '@/types/admin'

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

export function DemosManager() {
  const { message } = AntdApp.useApp()
  const [demos, setDemos] = useState<DemoRecord[]>(INITIAL_DEMOS)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [visibilityFilter, setVisibilityFilter] = useState<string>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<DemoRecord | null>(null)
  const [form] = Form.useForm<DemoFormValues>()

  const watchedType = Form.useWatch('type', form) ?? 'web'

  const categoryMap = useMemo(() => {
    const map = new Map<number, string>()
    INITIAL_CATEGORIES.forEach((c) => map.set(c.id, c.name))
    return map
  }, [])

  const filteredDemos = useMemo(() => {
    const q = search.trim().toLowerCase()
    return demos
      .filter((d) => {
        const matchQuery =
          !q || d.name.toLowerCase().includes(q) || d.slug.toLowerCase().includes(q)
        const matchType = typeFilter === 'all' || d.type === typeFilter
        const matchCat =
          categoryFilter === 'all' || String(d.category_id) === categoryFilter
        const matchVis =
          visibilityFilter === 'all' ||
          (visibilityFilter === 'visible' ? d.is_active : !d.is_active)
        return matchQuery && matchType && matchCat && matchVis
      })
      .sort((a, b) => a.sort_order - b.sort_order)
  }, [demos, search, typeFilter, categoryFilter, visibilityFilter])

  useEffect(() => {
    if (!modalOpen) return
    form.resetFields()
    if (editing) {
      form.setFieldsValue({
        name: editing.name,
        slug: editing.slug,
        category_id: editing.category_id,
        description: editing.description,
        thumbnail_url: editing.thumbnail_url,
        type: editing.type,
        source_url: editing.source_url,
        sort_order: editing.sort_order,
        is_active: editing.is_active,
        target_url: editing.config?.target_url,
        health_check_path: editing.config?.health_check_path || '/health',
        proxy_timeout: editing.config?.proxy_timeout ?? 30,
      })
    } else {
      form.setFieldsValue({
        type: 'web',
        category_id: INITIAL_CATEGORIES[0]?.id,
        thumbnail_url: '/assets/demo-robot.png',
        sort_order: demos.length + 1,
        is_active: true,
        health_check_path: '/health',
        proxy_timeout: 30,
      })
    }
  }, [modalOpen, editing, form])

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
    const now = new Date().toISOString()

    if (editing) {
      setDemos((prev) =>
        prev.map((item) => {
          if (item.id !== editing.id) return item
          return {
            ...item,
            name: values.name,
            slug: values.slug,
            category_id: values.category_id,
            description: values.description || '',
            thumbnail_url: values.thumbnail_url || '/assets/demo-robot.png',
            type: values.type,
            source_url: values.type === 'video' ? values.source_url || '' : '',
            sort_order: values.sort_order,
            is_active: values.is_active,
            updated_at: now,
            config:
              values.type === 'web'
                ? {
                    id: item.config?.id ?? Date.now(),
                    demo_id: item.id,
                    target_url: values.target_url || '',
                    health_check_path: values.health_check_path || '/health',
                    proxy_timeout: values.proxy_timeout ?? 30,
                    last_checked_at: item.config?.last_checked_at ?? null,
                    connection_status: item.config?.connection_status ?? 'online',
                  }
                : null,
          }
        })
      )
      message.success('Đã lưu thay đổi demo')
    } else {
      const nextId = Math.max(0, ...demos.map((d) => d.id)) + 1
      setDemos((prev) => [
        ...prev,
        {
          id: nextId,
          name: values.name,
          slug: values.slug,
          category_id: values.category_id,
          description: values.description || '',
          thumbnail_url: values.thumbnail_url || '/assets/demo-robot.png',
          type: values.type,
          source_url: values.type === 'video' ? values.source_url || '' : '',
          sort_order: values.sort_order,
          is_active: values.is_active,
          created_at: now,
          updated_at: now,
          config:
            values.type === 'web'
              ? {
                  id: nextId + 100,
                  demo_id: nextId,
                  target_url: values.target_url || '',
                  health_check_path: values.health_check_path || '/health',
                  proxy_timeout: values.proxy_timeout ?? 30,
                  last_checked_at: null,
                  connection_status: 'unknown',
                }
              : null,
        },
      ])
      message.success('Đã thêm demo mới')
    }

    setModalOpen(false)
  }

  const handleDelete = (record: DemoRecord) => {
    setDemos((prev) => prev.filter((item) => item.id !== record.id))
    message.success(`Đã xóa demo ${record.name}`)
  }

  return (
    <div className="w-full">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[36px] font-medium text-[#161616] tracking-[-0.01em]">
            Demo
          </h1>
          <p className="mt-2 text-[14px] leading-[22px] text-[#58636B]">
            Quản lý nội dung, thứ tự và trạng thái hiển thị. Dữ liệu minh họa.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={openCreateModal}
          className="!h-[44px] !px-8 !rounded-[6px] !text-[14px] !font-medium shrink-0"
        >
          Thêm demo
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.45fr_0.85fr_1fr_1fr] gap-4 items-start">
        <div>
          <label
            htmlFor="admin-demo-search"
            className="block text-[14px] leading-[22px] font-medium text-[#161616] mb-2"
          >
            Tìm demo
          </label>
          <Input
            id="admin-demo-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tên hoặc slug"
            allowClear
            className="!h-[44px] !rounded-[6px] !bg-white !border !border-[#D9DEDF] hover:!border-[#58636B] focus-within:!border-[#58636B] !text-[14px] !text-[#161616]"
          />
          <p className="mt-1.5 text-[12px] leading-[18px] text-[#58636B]">
            Tìm trong danh sách demo.
          </p>
        </div>

        <div>
          <label
            htmlFor="admin-demo-type"
            className="block text-[14px] leading-[22px] font-medium text-[#161616] mb-2"
          >
            Loại
          </label>
          <Select
            id="admin-demo-type"
            value={typeFilter}
            onChange={setTypeFilter}
            className="w-full !h-[44px] [&_.ant-select-selector]:!bg-white [&_.ant-select-selector]:!border-[#D9DEDF] hover:[&_.ant-select-selector]:!border-[#58636B] [&.ant-select-focused_.ant-select-selector]:!border-[#58636B] [&_.ant-select-selector]:!rounded-[6px] [&_.ant-select-selection-item]:!text-[#161616] [&_.ant-select-selection-item]:!font-medium"
            options={[
              { value: 'all', label: 'Tất cả' },
              { value: 'web', label: 'Website' },
              { value: 'video', label: 'Video' },
            ]}
          />
        </div>

        <div>
          <label
            htmlFor="admin-demo-category"
            className="block text-[14px] leading-[22px] font-medium text-[#161616] mb-2"
          >
            Danh mục
          </label>
          <Select
            id="admin-demo-category"
            value={categoryFilter}
            onChange={setCategoryFilter}
            className="w-full !h-[44px] [&_.ant-select-selector]:!bg-white [&_.ant-select-selector]:!border-[#D9DEDF] hover:[&_.ant-select-selector]:!border-[#58636B] [&.ant-select-focused_.ant-select-selector]:!border-[#58636B] [&_.ant-select-selector]:!rounded-[6px] [&_.ant-select-selection-item]:!text-[#161616] [&_.ant-select-selection-item]:!font-medium"
            options={[
              { value: 'all', label: 'Tất cả' },
              ...INITIAL_CATEGORIES.map((c) => ({
                value: String(c.id),
                label: c.name,
              })),
            ]}
          />
        </div>

        <div>
          <label
            htmlFor="admin-demo-visibility"
            className="block text-[14px] leading-[22px] font-medium text-[#161616] mb-2"
          >
            Hiển thị
          </label>
          <Select
            id="admin-demo-visibility"
            value={visibilityFilter}
            onChange={setVisibilityFilter}
            className="w-full !h-[44px] [&_.ant-select-selector]:!bg-white [&_.ant-select-selector]:!border-[#D9DEDF] hover:[&_.ant-select-selector]:!border-[#58636B] [&.ant-select-focused_.ant-select-selector]:!border-[#58636B] [&_.ant-select-selector]:!rounded-[6px] [&_.ant-select-selection-item]:!text-[#161616] [&_.ant-select-selection-item]:!font-medium"
            options={[
              { value: 'all', label: 'Tất cả' },
              { value: 'visible', label: 'Đang hiển thị' },
              { value: 'hidden', label: 'Đang ẩn' },
            ]}
          />
        </div>
      </div>

      {/* Table Card */}
      <Card variant="default" className="mt-5 !rounded-[8px] !bg-white !p-6 overflow-x-auto">
        <div className="min-w-[820px]">
          {/* Column Header */}
          <div className="grid grid-cols-[116px_1.35fr_1.1fr_110px_110px_90px_96px] items-center px-4 pb-4 text-[13px] leading-[20px] font-medium text-[#58636B]">
            <span />
            <span>Demo</span>
            <span>Danh mục</span>
            <span>Loại</span>
            <span>Hiển thị</span>
            <span>Thứ tự</span>
            <span>Thao tác</span>
          </div>

          {/* Bordered Rows */}
          {filteredDemos.length === 0 ? (
            <div className="border border-[#E8EDED] rounded-[4px] py-12 text-center text-[14px] text-[#58636B]">
              Không có demo phù hợp với bộ lọc hiện tại.
            </div>
          ) : (
            <div className="border border-[#E8EDED] divide-y divide-[#E8EDED]">
              {filteredDemos.map((demo) => (
                <div
                  key={demo.id}
                  className="grid grid-cols-[116px_1.35fr_1.1fr_110px_110px_90px_96px] items-center px-4 py-3.5 bg-white hover:bg-[#FAFBFB] transition-colors"
                >
                  <div>
                    <img
                      src={demo.thumbnail_url || '/assets/demo-robot.png'}
                      alt={demo.name}
                      className="w-[96px] h-[54px] rounded-[4px] object-cover bg-[#E8EDED]"
                    />
                  </div>

                  <div className="text-[14px] leading-[22px] font-medium text-[#161616] pr-4">
                    {demo.name}
                  </div>

                  <div className="text-[14px] leading-[22px] text-[#161616] pr-4">
                    {categoryMap.get(demo.category_id) || '—'}
                  </div>

                  <div>
                    {demo.type === 'web' ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-[4px] border border-[#D9DEDF] bg-white text-[12px] leading-[20px] text-[#58636B]">
                        Website
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-[4px] border border-[#C5D9E8] bg-white text-[12px] leading-[20px] text-[#1D6495]">
                        Video
                      </span>
                    )}
                  </div>

                  <div>
                    {demo.is_active ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-[4px] border border-[#D9DEDF] bg-white text-[12px] leading-[20px] text-[#1E7E34]">
                        Hiển thị
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-[4px] border border-[#D9DEDF] bg-white text-[12px] leading-[20px] text-[#58636B]">
                        Ẩn
                      </span>
                    )}
                  </div>

                  <div className="text-[14px] leading-[22px] text-[#161616]">{demo.sort_order}</div>

                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => openEditModal(demo)}
                      aria-label={`Sửa ${demo.name}`}
                      className="text-[16px] text-[#58636B] hover:text-[#161616] transition-colors cursor-pointer"
                    >
                      <EditOutlined />
                    </button>
                    <Popconfirm
                      title={`Xóa demo ${demo.name}?`}
                      okText="Xóa"
                      cancelText="Hủy"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => handleDelete(demo)}
                    >
                      <button
                        type="button"
                        aria-label={`Xóa ${demo.name}`}
                        className="text-[16px] text-[#DD3333] hover:text-[#B32424] transition-colors cursor-pointer"
                      >
                        <DeleteOutlined />
                      </button>
                    </Popconfirm>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Bottom Count */}
      <p className="mt-4 text-[13px] leading-[20px] text-[#58636B]">
        {filteredDemos.length > 0 ? `1 - ${filteredDemos.length}` : '0'} / {demos.length} demo
        minh họa
      </p>

      {/* Create / Edit Modal */}
      <Modal
        title={editing ? `Sửa demo — ${editing.name}` : 'Thêm demo mới'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        okText={editing ? 'Lưu thay đổi' : 'Thêm demo'}
        cancelText="Hủy"
        width={640}
      >
        <Form form={form} layout="vertical" className="mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Form.Item
              name="name"
              label="Tên demo"
              rules={[{ required: true, message: 'Vui lòng nhập tên demo' }]}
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
            >
              <Input placeholder="mesgo" />
            </Form.Item>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Form.Item
              name="category_id"
              label="Danh mục"
              rules={[{ required: true, message: 'Vui lòng chọn danh mục' }]}
            >
              <Select
                options={INITIAL_CATEGORIES.map((c) => ({
                  value: c.id,
                  label: c.parent_id ? `  ${c.name}` : c.name,
                }))}
              />
            </Form.Item>

            <Form.Item name="type" label="Loại" rules={[{ required: true }]}>
              <Radio.Group optionType="button" buttonStyle="solid">
                <Radio.Button value="web">Website</Radio.Button>
                <Radio.Button value="video">Video</Radio.Button>
              </Radio.Group>
            </Form.Item>
          </div>

          <Form.Item name="description" label="Mô tả">
            <Input.TextArea rows={2} placeholder="Mô tả ngắn về demo..." />
          </Form.Item>

          <Form.Item name="thumbnail_url" label="Ảnh đại diện (thumbnail_url)">
            <Input placeholder="/assets/demo-robot.png" />
          </Form.Item>

          {watchedType === 'web' ? (
            <>
              <Divider orientation="horizontal">Cấu hình kết nối LAN (demo_configs)</Divider>
              <Form.Item
                name="target_url"
                label="URL nội bộ (target_url)"
                rules={[{ required: true, message: 'Vui lòng nhập URL đích' }]}
              >
                <Input placeholder="http://192.168.10.21:8081" />
              </Form.Item>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Form.Item name="health_check_path" label="Health check path">
                  <Input placeholder="/health" />
                </Form.Item>
                <Form.Item name="proxy_timeout" label="Timeout (giây)">
                  <InputNumber min={5} max={300} className="!w-full" />
                </Form.Item>
              </div>
            </>
          ) : (
            <Form.Item
              name="source_url"
              label="Đường dẫn Video (source_url)"
              rules={[{ required: true, message: 'Vui lòng nhập đường dẫn video' }]}
            >
              <Input placeholder="https://cdn.kaizengo.vn/videos/intro.mp4" />
            </Form.Item>
          )}

          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="sort_order" label="Thứ tự">
              <InputNumber min={1} className="!w-full" />
            </Form.Item>
            <Form.Item name="is_active" label="Hiển thị" valuePropName="checked">
              <Switch />
            </Form.Item>
          </div>
        </Form>
      </Modal>
    </div>
  )
}
