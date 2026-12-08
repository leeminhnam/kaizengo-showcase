'use client'

import { Input as AntInput } from 'antd'
import type { TextAreaProps as AntTextAreaProps } from 'antd/es/input'

export interface TextareaProps extends AntTextAreaProps {
  label?: string
  srOnlyLabel?: boolean
  helperText?: string
  error?: string
  containerClassName?: string
}

export function Textarea({
  id,
  label,
  srOnlyLabel = false,
  helperText,
  error,
  rows = 4,
  className = '',
  containerClassName = '',
  ...rest
}: TextareaProps) {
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

      <AntInput.TextArea
        id={id}
        rows={rows}
        status={error ? 'error' : undefined}
        className={`!rounded-[8px] !bg-[#F3F4F4] !text-[15px] !text-[#161616] !px-4 !py-3 ${className}`}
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
