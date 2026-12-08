'use client'

import { Card as AntCard, type CardProps as AntCardProps } from 'antd'
import type { ReactNode } from 'react'

export type CardVariant = 'default' | 'subtle' | 'compact'

export interface CardProps extends Omit<AntCardProps, 'variant'> {
  variant?: CardVariant
  interactive?: boolean
  children: ReactNode
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default: '!bg-white !rounded-[16px] !border-0',
  subtle: '!bg-[#F3F4F4] !rounded-[12px] !border-0',
  compact: '!bg-white !rounded-[10px] !border-0',
}

export function Card({
  variant = 'default',
  interactive = false,
  className = '',
  styles,
  children,
  ...rest
}: CardProps) {
  const classes = [
    '!shadow-none',
    VARIANT_CLASSES[variant],
    interactive
      ? 'transition-all duration-200 hover:!shadow-[0_14px_36px_rgba(22,22,22,0.08)]'
      : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <AntCard
      variant="borderless"
      className={classes}
      styles={{
        body: { padding: 0, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' },
        ...styles,
      }}
      {...rest}
    >
      {children}
    </AntCard>
  )
}

export function CardHeader({
  className = '',
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return <div className={className}>{children}</div>
}

export function CardTitle({
  className = '',
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <h3
      className={`text-[22px] leading-[30.8px] font-medium text-[#262A2D] tracking-[-0.01em] ${className}`}
    >
      {children}
    </h3>
  )
}

export function CardDescription({
  className = '',
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <p className={`text-[17px] leading-[25.5px] font-normal text-[#58636B] ${className}`}>
      {children}
    </p>
  )
}

export function CardContent({
  className = '',
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return <div className={className}>{children}</div>
}

export function CardFooter({
  className = '',
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return <div className={className}>{children}</div>
}
