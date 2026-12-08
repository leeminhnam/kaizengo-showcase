'use client'

import { Divider as AntDivider, type DividerProps as AntDividerProps } from 'antd'

export type DividerTone = 'light' | 'dark'
export type DividerOrientation = 'horizontal' | 'vertical'

export interface DividerProps extends Omit<AntDividerProps, 'type' | 'orientation'> {
  tone?: DividerTone
  orientation?: DividerOrientation
}

export function Divider({
  tone = 'light',
  orientation = 'horizontal',
  className = '',
  ...rest
}: DividerProps) {
  const toneClass = tone === 'dark' ? '!border-[#2A2E31]' : '!border-[#E8EDED]'

  return (
    <AntDivider
      orientation={orientation}
      className={`!m-0 ${toneClass} ${className}`}
      {...rest}
    />
  )
}
