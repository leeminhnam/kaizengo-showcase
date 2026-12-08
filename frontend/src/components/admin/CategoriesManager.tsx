'use client'

import { DeleteOutlined, EditOutlined } from '@ant-design/icons'
import {
  App as AntdApp,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Switch,
} from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { Button, Card } from '@/components/ui'
import { INITIAL_CATEGORIES } from '@/data/adminMock'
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

export function CategoriesManager() {
  const { message } = AntdApp.useApp()
  const [categories, setCategories] = useState<CategoryRecord[]>(INITIAL_CATEGORIES)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<CategoryRecord | null>(null)
  const [form] = Form.useForm<CategoryFormValues>()

  const parentMap = useMemo(() => {
    const map = new Map<number, string>()
    categories.forEach((c) => map.set(c.id, c.name))
    return map
  }, [categories])

  // Order parents by sort_order, with their children immediately beneath
  const orderedCategories = useMemo(() => {
    const roots = categories
      .filter((c) => c.parent_id === null)
      .sort((a, b) => a.sort_order - b.sort_order)
    const result: CategoryRecord[] = []
    roots.forEach((root) => {
      result.push(root)
      const children = categories
        .filter((c) => c.parent_id === root.id)
        .sort((a, b) => a.sort_order - b.sort_order)
      result.push(...children)
    })
    return result
  }, [categories])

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
        sort_order: categories.filter((c) => c.parent_id === null).length + 1,
        is_active: true,
      })
    }
  }, [modalOpen, editing, form])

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
    const now = new Date().toISOString()

    if (editing) {
      setCategories((prev) =>
        prev.map((item) =>
          item.id === editing.id
            ? {
                ...item,
                ...values,
                parent_id: values.parent_id ?? null,
                updated_at: now,
              }
            : item
        )
      )
      message.success('Đã lưu thay đổi danh mục')
    } else {
      const nextId = Math.max(0, ...categories.map((c) => c.id)) + 1
      setCategories((prev) => [
        ...prev,
        {
          id: nextId,
          ...values,
          parent_id: values.parent_id ?? null,
          created_at: now,
          updated_at: now,
        },
      ])
      message.success('Đã thêm danh mục mới')
    }

    setModalOpen(false)
  }

  const handleDelete = (record: CategoryRecord) => {
    const hasChild = categories.some((c) => c.parent_id === record.id)
    if (hasChild) {
      message.error('Không thể xóa danh mục đang chứa danh mục con.')
      return
    }
    setCategories((prev) => prev.filter((item) => item.id !== record.id))
    message.success(`Đã xóa danh mục ${record.name}`)
  }

  // Count children per parent for clear hierarchy indicator
  const childCountMap = useMemo(() => {
    const counts = new Map<number, number>()
    categories.forEach((c) => {
      if (c.parent_id !== null) {
        counts.set(c.parent_id, (counts.get(c.parent_id) ?? 0) + 1)
      }
    })
    return counts
  }, [categories])

  // Max 2 levels: only root categories can be selected as parent
  const rootOptions = categories
    .filter((c) => c.parent_id === null && (!editing || c.id !== editing.id))
    .map((c) => ({ value: c.id, label: c.name }))

  return (
    <div className="w-full">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[36px] font-medium text-[#161616] tracking-[-0.01em]">
            Danh mục
          </h1>
          <p className="mt-2 text-[14px] leading-[22px] text-[#58636B]">
            Tối đa hai cấp. Demo có thể thuộc trực tiếp danh mục cha. Dữ liệu minh họa.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={openCreateModal}
          className="!h-[44px] !px-8 !rounded-[6px] !text-[14px] !font-medium shrink-0"
        >
          Thêm danh mục
        </Button>
      </div>

      {/* Table Card */}
      <Card variant="default" className="mt-7 !rounded-[8px] !bg-white !p-6 overflow-x-auto">
        <div className="min-w-[720px]">
          {/* Header */}
          <div className="grid grid-cols-[1.6fr_1.1fr_100px_130px_96px] items-center px-4 pb-4 text-[13px] leading-[20px] font-medium text-[#58636B]">
            <span>Tên danh mục</span>
            <span>Danh mục cha</span>
            <span>Thứ tự</span>
            <span>Hiển thị</span>
            <span>Thao tác</span>
          </div>

          {/* Bordered Rows */}
          <div className="border border-[#E8EDED] divide-y divide-[#E8EDED]">
            {orderedCategories.map((cat) => {
              const isChild = cat.parent_id !== null
              const childCount = childCountMap.get(cat.id) ?? 0
              return (
                <div
                  key={cat.id}
                  className={`grid grid-cols-[1.6fr_1.1fr_100px_130px_96px] items-center px-4 py-5 transition-colors ${
                    isChild
                      ? 'bg-[#F8FAFA] hover:bg-[#F2F5F5]'
                      : 'bg-white hover:bg-[#FAFBFB]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 pr-4">
                    {isChild ? (
                      <div className="flex items-center pl-5">
                        <span
                          aria-hidden="true"
                          className="inline-block w-4 h-4 -mt-2 mr-2.5 border-l-2 border-b-2 border-[#B8C2C7] rounded-bl-[4px] shrink-0"
                        />
                        <span className="text-[14px] leading-[22px] font-normal text-[#262A2D]">
                          {cat.name}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2.5">
                        <span className="text-[15px] leading-[22px] font-semibold text-[#161616]">
                          {cat.name}
                        </span>
                        {childCount > 0 && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] bg-[#F0F3F3] text-[11px] leading-[16px] font-medium text-[#58636B]">
                            {childCount} mục con
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="text-[14px] leading-[22px] text-[#58636B]">
                    {isChild ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-[4px] bg-white border border-[#E2E7E8] text-[12px] text-[#58636B]">
                        {parentMap.get(cat.parent_id!) || '—'}
                      </span>
                    ) : (
                      'Không có'
                    )}
                  </div>

                  <div className="text-[14px] leading-[22px] text-[#161616]">{cat.sort_order}</div>

                  <div>
                    {cat.is_active ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-[4px] border border-[#D9DEDF] bg-white text-[12px] leading-[20px] text-[#1E7E34]">
                        Hiển thị
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-[4px] border border-[#D9DEDF] bg-white text-[12px] leading-[20px] text-[#58636B]">
                        Ẩn
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => openEditModal(cat)}
                      aria-label={`Sửa ${cat.name}`}
                      className="text-[16px] text-[#58636B] hover:text-[#161616] transition-colors cursor-pointer"
                    >
                      <EditOutlined />
                    </button>
                    <Popconfirm
                      title={`Xóa danh mục ${cat.name}?`}
                      okText="Xóa"
                      cancelText="Hủy"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => handleDelete(cat)}
                    >
                      <button
                        type="button"
                        aria-label={`Xóa ${cat.name}`}
                        className="text-[16px] text-[#DD3333] hover:text-[#B32424] transition-colors cursor-pointer"
                      >
                        <DeleteOutlined />
                      </button>
                    </Popconfirm>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </Card>

      {/* Create / Edit Modal */}
      <Modal
        title={editing ? `Sửa danh mục — ${editing.name}` : 'Thêm danh mục'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        okText={editing ? 'Lưu thay đổi' : 'Thêm danh mục'}
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical" className="mt-4">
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

          <Form.Item name="parent_id" label="Danh mục cha (tối đa 2 cấp)">
            <Select allowClear placeholder="Không có (danh mục gốc)" options={rootOptions} />
          </Form.Item>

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
