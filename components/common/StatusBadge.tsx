'use client'

import { STATUS_COLORS, statusLabel } from '@/lib/utils'

interface StatusBadgeProps {
  status: string
  size?: 'sm' | 'md'
}

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const colors = STATUS_COLORS[status] || { text: '#6B7280', bg: '#F3F4F6', dot: '#6B7280' }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs'}`}
      style={{ color: colors.text, backgroundColor: colors.bg }}
    >
      <span
        className="rounded-full flex-shrink-0"
        style={{ width: size === 'sm' ? 5 : 6, height: size === 'sm' ? 5 : 6, backgroundColor: colors.dot }}
      />
      {statusLabel(status)}
    </span>
  )
}
