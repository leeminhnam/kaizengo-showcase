'use client'

import { Select as AntSelect, type SelectProps as AntSelectProps } from 'antd'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectProps extends Omit<AntSelectProps<string>, 'options'> {
  id?: string
  label?: string
  srOnlyLabel?: boolean
  options: SelectOption[]
  helperText?: string
  error?: string
  containerClassName?: string
}

export function Select({
  id,
  label,
  srOnlyLabel = false,
  options,
  helperText,
  error,
  className = '',
  containerClassName = '',
  ...rest
}: SelectProps) {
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

      <AntSelect
        id={id}
        options={options}
        status={error ? 'error' : undefined}
        className={`w-full !h-[52px] ${className}`}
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
