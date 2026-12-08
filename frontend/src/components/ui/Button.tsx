'use client'

import { Button as AntButton, type ButtonProps as AntButtonProps } from 'antd'
import Link from 'next/link'
import type { ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'dark' | 'ink' | 'secondary' | 'outline' | 'ghost'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps
  extends Omit<AntButtonProps, 'type' | 'variant' | 'size' | 'color' | 'href' | 'block'> {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  href?: string
  nativeLink?: boolean
  children: ReactNode
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: '!bg-[#DD3333] hover:!bg-[#C52B2B] !text-white !border-transparent !font-semibold',
  dark: '!bg-[#262A2D] hover:!bg-[#161616] !text-white !border-transparent !font-semibold',
  ink: '!bg-[#161616] hover:!bg-[#262A2D] !text-white !border-transparent !font-medium',
  secondary: '!bg-[#F3F4F4] hover:!bg-[#E8EDED] !text-[#161616] !border-transparent !font-medium',
  outline: '!bg-white hover:!bg-[#F5F7F7] !text-[#161616] !border !border-[#D9DEDF] !font-medium',
  ghost: '!bg-white hover:!bg-[#F3F4F4] !text-[#161616] !border-transparent !font-medium',
}

const SIZE_MAP: Record<ButtonSize, { antSize: AntButtonProps['size']; className: string }> = {
  sm: { antSize: 'small', className: '!h-[40px] !px-5 !text-[14px]' },
  md: { antSize: 'middle', className: '!h-[52px] !px-5 !text-[16px]' },
  lg: { antSize: 'large', className: '!h-[56px] !px-6 !text-[16px]' },
}

export function Button({
  variant = 'primary',
  size = 'lg',
  fullWidth = false,
  href,
  nativeLink = false,
  className = '',
  children,
  onClick,
  ...rest
}: ButtonProps) {
  const { antSize, className: sizeClass } = SIZE_MAP[size]
  const mergedClass = [
    '!rounded-[8px] !shadow-none inline-flex items-center justify-center',
    VARIANT_CLASSES[variant],
    sizeClass,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  if (href) {
    const linkClass = fullWidth ? 'block w-full' : 'inline-block'
    const buttonEl = (
      <AntButton
        type={variant === 'primary' ? 'primary' : 'default'}
        size={antSize}
        block={fullWidth}
        className={mergedClass}
        {...rest}
      >
        {children}
      </AntButton>
    )
    if (nativeLink) {
      return (
        <a
          href={href}
          onClick={onClick as React.MouseEventHandler<HTMLAnchorElement> | undefined}
          className={linkClass}
        >
          {buttonEl}
        </a>
      )
    }
    return (
      <Link
        href={href}
        onClick={onClick as React.MouseEventHandler<HTMLAnchorElement> | undefined}
        className={linkClass}
      >
        {buttonEl}
      </Link>
    )
  }

  return (
    <AntButton
      type={variant === 'primary' ? 'primary' : 'default'}
      size={antSize}
      block={fullWidth}
      onClick={onClick}
      className={mergedClass}
      {...rest}
    >
      {children}
    </AntButton>
  )
}
