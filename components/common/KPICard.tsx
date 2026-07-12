'use client'

import { LucideIcon } from 'lucide-react'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface KPICardProps {
  title: string
  value: string | number
  subtitle?: string
  icon?: LucideIcon
  iconColor?: string
  iconBg?: string
  trend?: { value: number; label: string }
  accent?: boolean
  className?: string
}

export function KPICard({
  title,
  value,
  subtitle,
  icon: Icon,
  iconColor = '#F5A623',
  iconBg = '#FEF6E4',
  trend,
  accent,
  className,
}: KPICardProps) {
  return (
    <div
      className={cn(
        'kpi-card rounded-[10px] border border-border bg-white p-5 shadow-sm hover:shadow-md transition-all duration-200 animate-fade-in',
        accent && 'border-amber-400/40',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground truncate">{title}</p>
          <p className="mt-2 font-display text-2xl font-bold text-foreground leading-none">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1.5 text-xs text-muted-foreground">{subtitle}</p>
          )}
          {trend && (
            <div className={`mt-2 flex items-center gap-1 text-xs font-medium ${trend.value >= 0 ? 'text-green-600' : 'text-red-500'}`}>
              {trend.value >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              <span>{Math.abs(trend.value)}% {trend.label}</span>
            </div>
          )}
        </div>
        {Icon && (
          <div
            className="flex-shrink-0 rounded-xl p-2.5"
            style={{ backgroundColor: iconBg }}
          >
            <Icon className="h-5 w-5" style={{ color: iconColor }} strokeWidth={2} />
          </div>
        )}
      </div>
    </div>
  )
}
