'use client'

import { Input as AntInput, type InputProps as AntInputProps } from 'antd'
import type { ReactNode } from 'react'

export type InputSize = 'md' | 'lg'

export interface InputProps extends Omit<AntInputProps, 'size' | 'prefix'> {
  label?: string
  srOnlyLabel?: boolean
  helperText?: string
  error?: string
  leftIcon?: ReactNode
  size?: InputSize
  containerClassName?: string
}

export function Input({
  id,
  label,
  srOnlyLabel = false,
  helperText,
  error,
  leftIcon,
  size = 'lg',
  className = '',
  containerClassName = '',
  ...rest
}: InputProps) {
  return (
    <div className={`w-full ${containerClassName}`}>
      {label && (
        <label
          htmlFor={id}
          className={
            srOnlyLabel
              ? 'sr-only'
              : 'block mb-2 text-[14px] leading-[20px] font-medium text-[#262A2D]'
          }
        >
          {label}
        </label>
      )}

      <AntInput
        id={id}
        size={size === 'lg' ? 'large' : 'middle'}
        prefix={leftIcon}
        status={error ? 'error' : undefined}
        allowClear
        className={[
          '!rounded-[8px] !bg-[#F3F4F4] !text-[#161616]',
          size === 'lg' ? '!h-[60px] lg:!h-[64px] !text-[18px]' : '!h-[48px] !text-[15px]',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      />

      {error ? (
        <p className="mt-1.5 text-[13px] leading-[18px] text-[#DD3333]">{error}</p>
      ) : helperText ? (
        <p className="mt-1.5 text-[13px] leading-[18px] text-[#5C6268]">{helperText}</p>
      ) : null}
    </div>
  )
}
