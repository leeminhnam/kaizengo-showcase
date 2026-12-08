import type { HTMLAttributes, ReactNode } from 'react'

export type ContainerSize = 'default' | 'wide' | 'viewer'

export interface ContainerProps extends HTMLAttributes<HTMLDivElement> {
  size?: ContainerSize
  children: ReactNode
}

const SIZE_CLASSES: Record<ContainerSize, string> = {
  default: 'max-w-[1120px] px-6 lg:px-0',
  wide: 'max-w-[1296px] px-6 lg:px-8',
  viewer: 'max-w-[1392px] px-4 md:px-6',
}

export function Container({
  size = 'default',
  className = '',
  children,
  ...rest
}: ContainerProps) {
  return (
    <div className={`w-full mx-auto ${SIZE_CLASSES[size]} ${className}`} {...rest}>
      {children}
    </div>
  )
}
