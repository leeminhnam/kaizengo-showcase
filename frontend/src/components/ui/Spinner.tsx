'use client'

import { Spin as AntSpin, type SpinProps as AntSpinProps } from 'antd'

export type SpinnerSize = 'sm' | 'md' | 'lg'

export interface SpinnerProps extends Omit<AntSpinProps, 'size'> {
  size?: SpinnerSize
  label?: string
}

const SIZE_MAP: Record<SpinnerSize, AntSpinProps['size']> = {
  sm: 'small',
  md: 'default',
  lg: 'large',
}

export function Spinner({ size = 'md', label, className = '', ...rest }: SpinnerProps) {
  return <AntSpin size={SIZE_MAP[size]} tip={label} className={className} {...rest} />
}
