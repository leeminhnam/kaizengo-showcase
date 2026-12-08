'use client'

import { HolderOutlined } from '@ant-design/icons'
import {
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DraggableAttributes,
  type DraggableSyntheticListeners,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { Tooltip } from 'antd'

export function useAdminDndSensors() {
  return useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 140, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )
}

export function DragHandle({
  disabled,
  disabledTip = 'Xóa bộ lọc để kéo thả thứ tự',
  active = false,
  label,
  attributes,
  listeners,
}: {
  disabled?: boolean
  disabledTip?: string
  active?: boolean
  label: string
  attributes?: DraggableAttributes
  listeners?: DraggableSyntheticListeners
}) {
  const button = (
    <button
      type="button"
      disabled={disabled}
      aria-label={label}
      {...(disabled ? {} : attributes)}
      {...(disabled ? {} : listeners)}
      className={`inline-flex items-center justify-center w-[28px] h-[32px] rounded-[5px] touch-none transition-colors ${
        disabled
          ? 'text-[#C5CCD1] cursor-not-allowed'
          : active
            ? 'bg-[#FDF0F0] text-[#DD3333] cursor-grabbing'
            : 'text-[#859099] hover:text-[#161616] hover:bg-[#F0F3F3] cursor-grab active:cursor-grabbing'
      }`}
    >
      <HolderOutlined className="text-[14px]" />
    </button>
  )

  if (disabled) {
    return <Tooltip title={disabledTip}>{button}</Tooltip>
  }
  return button
}

export function DropIndicator({ insetLeft = 0 }: { insetLeft?: number }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none flex items-center w-full"
      style={{ paddingLeft: insetLeft }}
    >
      <span className="w-[6px] h-[6px] rounded-full bg-[#DD3333] shrink-0" />
      <span className="h-[2px] flex-1 bg-[#DD3333]" />
    </div>
  )
}
