'use client'

import { Alert as AntAlert, type AlertProps as AntAlertProps } from 'antd'
import type { ReactNode } from 'react'

export type AlertVariant = 'info' | 'success' | 'warning' | 'error'

export interface AlertProps
  extends Omit<AntAlertProps, 'type' | 'variant' | 'title' | 'description'> {
  variant?: AlertVariant
  title?: string
  children: ReactNode
}

export function Alert({
  variant = 'info',
  title,
  className = '',
  children,
  ...rest
}: AlertProps) {
  return (
    <AntAlert
      type={variant}
      title={title ?? children}
      description={title ? children : undefined}
      showIcon
      className={`!rounded-[8px] ${className}`}
      {...rest}
    />
  )
}
