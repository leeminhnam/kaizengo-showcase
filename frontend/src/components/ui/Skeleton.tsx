'use client'

import { Skeleton as AntSkeleton } from 'antd'
import type { HTMLAttributes } from 'react'

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  rounded?: 'sm' | 'md' | 'lg' | 'full'
}

const ROUNDED_CLASSES = {
  sm: '!rounded-[4px]',
  md: '!rounded-[8px]',
  lg: '!rounded-[12px]',
  full: '!rounded-full',
}

export function Skeleton({ rounded = 'md', className = '' }: SkeletonProps) {
  return (
    <AntSkeleton.Node
      active
      className={`!w-full ${ROUNDED_CLASSES[rounded]} ${className}`}
    />
  )
}

export function DemoCardSkeleton() {
  return (
    <div className="bg-white rounded-[10px] flex flex-col gap-4">
      <AntSkeleton.Image active className="!w-full !h-[185px] !rounded-[10px]" />
      <AntSkeleton active title={{ width: '65%' }} paragraph={{ rows: 1, width: '40%' }} />
      <AntSkeleton.Button active block className="!h-[56px] !rounded-[8px]" />
    </div>
  )
}
