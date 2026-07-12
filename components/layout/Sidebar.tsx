'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Truck, Users, Navigation, Wrench, Fuel,
  BarChart3, Settings, LogOut, Zap
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { canAccess, ROLE_LABELS } from '@/types'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { href: '/dashboard',    label: 'Dashboard',       icon: LayoutDashboard, module: 'dashboard'   },
  { href: '/vehicles',     label: 'Vehicle Registry', icon: Truck,           module: 'vehicles'    },
  { href: '/drivers',      label: 'Drivers & Safety', icon: Users,           module: 'drivers'     },
  { href: '/trips',        label: 'Trip Dispatcher',  icon: Navigation,      module: 'trips'       },
  { href: '/maintenance',  label: 'Maintenance',      icon: Wrench,          module: 'maintenance' },
  { href: '/fuel',         label: 'Fuel & Expenses',  icon: Fuel,            module: 'fuel'        },
  { href: '/analytics',   label: 'Reports & Analytics', icon: BarChart3,    module: 'analytics'   },
  { href: '/settings',     label: 'Settings & RBAC',  icon: Settings,        module: 'settings'    },
]

export function Sidebar() {
  const pathname = usePathname()
  const { user, logout } = useAuthStore()

  const role = user?.role || 'dispatcher'
  const visibleItems = NAV_ITEMS.filter(item => canAccess(role, item.module))

  return (
    <aside
      className="fixed left-0 top-0 h-screen w-[216px] flex flex-col z-30"
      style={{ backgroundColor: '#0B0F14' }}
    >
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-5 border-b border-white/[0.06]">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400 flex-shrink-0">
          <Zap className="h-4 w-4 text-[#0B0F14]" strokeWidth={2.5} />
        </div>
        <div>
          <span className="font-display font-bold text-white text-[15px] leading-none">TransitOps</span>
          <div className="text-[10px] text-white/30 font-mono mt-0.5">v1.0.0</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2">
        <div className="space-y-0.5">
          {visibleItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
            const Icon = item.icon

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'group flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all duration-150',
                  isActive
                    ? 'sidebar-active text-amber-400'
                    : 'text-white/50 hover:text-white/90 hover:bg-white/[0.05]'
                )}
                style={isActive ? { backgroundColor: '#1B2330' } : {}}
              >
                <Icon
                  className={cn('h-[17px] w-[17px] flex-shrink-0 transition-colors', isActive ? 'text-amber-400' : 'text-white/40 group-hover:text-white/70')}
                  strokeWidth={2}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>

      {/* Footer */}
      <div className="border-t border-white/[0.06] p-3">
        <div className="flex items-center gap-2 px-2 py-2 mb-1 rounded-lg">
          <div className="h-7 w-7 rounded-full bg-amber-400/20 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-bold text-amber-400">
              {user?.email?.[0]?.toUpperCase() ?? 'U'}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-white/80 truncate font-medium">{user?.email ?? 'user@transitops.io'}</p>
            <p className="text-[10px] text-white/40 truncate">{ROLE_LABELS[role] ?? role}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-all duration-150 font-medium"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </aside>
  )
}
