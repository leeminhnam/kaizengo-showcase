'use client'

import { Drawer as AntDrawer, Modal as AntModal } from 'antd'
import type { ReactNode } from 'react'

export type ModalVariant = 'center' | 'fullscreen'

export interface ModalProps {
  open: boolean
  onClose: () => void
  ariaLabel: string
  variant?: ModalVariant
  className?: string
  children: ReactNode
}

export function Modal({
  open,
  onClose,
  ariaLabel,
  variant = 'center',
  className = '',
  children,
}: ModalProps) {
  if (variant === 'fullscreen') {
    return (
      <AntDrawer
        open={open}
        onClose={onClose}
        placement="right"
        size="large"
        closable={false}
        aria-label={ariaLabel}
        styles={{
          wrapper: { width: '100%' },
          body: {
            padding: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          },
        }}
      >
        <div className={`min-h-full flex flex-col justify-between ${className}`}>{children}</div>
      </AntDrawer>
    )
  }

  return (
    <AntModal
      open={open}
      onCancel={onClose}
      footer={null}
      centered
      destroyOnHidden
      aria-label={ariaLabel}
      className={className}
    >
      {children}
    </AntModal>
  )
}
