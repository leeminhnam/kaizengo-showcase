'use client'

import type { ReactNode } from 'react'
import { Card } from './Card'

export interface EmptyStateProps {
  title: string
  description?: string
  icon?: ReactNode
  action?: ReactNode
  className?: string
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <Card
      variant="subtle"
      className={`w-full px-6 py-12 lg:px-10 lg:py-16 ${className}`}
    >
      {icon && <div className="mb-5 text-[#58636B]">{icon}</div>}
      <h3 className="text-[28px] lg:text-[34px] leading-[36px] lg:leading-[47.6px] font-medium text-[#161616]">
        {title}
      </h3>
      {description && (
        <p className="mt-4 max-w-[780px] text-[17px] lg:text-[20px] leading-[26px] lg:leading-[28px] text-[#5C6268]">
          {description}
        </p>
      )}
      {action && <div className="mt-10">{action}</div>}
    </Card>
  )
}
