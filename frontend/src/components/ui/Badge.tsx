'use client'

import { Tag as AntTag, type TagProps as AntTagProps } from 'antd'
import type { ReactNode } from 'react'

export type BadgeVariant = 'brand' | 'neutral' | 'white' | 'dark' | 'success' | 'warning'
export type BadgeSize = 'sm' | 'md'

export interface BadgeProps extends Omit<AntTagProps, 'color' | 'variant'> {
  variant?: BadgeVariant
  size?: BadgeSize
  children: ReactNode
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  brand: '!bg-[#F3F4F4] !text-[#C52B2B]',
  neutral: '!bg-[#E8EDED] !text-[#58636B]',
  white: '!bg-white !text-[#58636B]',
  dark: '!bg-[#262A2D] !text-white',
  success: '!bg-emerald-50 !text-emerald-700',
  warning: '!bg-amber-50 !text-amber-700',
}

const SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: '!h-[24px] !px-2.5 !text-[11px] !leading-[12.1px]',
  md: '!h-[28px] !px-3 !text-[12px] !leading-[16px]',
}

export function Badge({
  variant = 'neutral',
  size = 'md',
  className = '',
  children,
  ...rest
}: BadgeProps) {
  return (
    <AntTag
      bordered={false}
      className={[
        '!m-0 inline-flex items-center !rounded-[4px] !font-medium shrink-0',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </AntTag>
  )
}
