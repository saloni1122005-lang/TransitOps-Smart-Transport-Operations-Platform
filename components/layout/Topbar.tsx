'use client'

import { Search, Sun, Moon } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { ROLE_LABELS } from '@/types'
import { useState, useEffect } from 'react'

const ROLE_COLORS: Record<string, string> = {
  fleet_manager:     'bg-amber-100 text-amber-800 border border-amber-200',
  dispatcher:        'bg-blue-50 text-blue-700 border border-blue-200',
  safety_officer:    'bg-green-50 text-green-700 border border-green-200',
  financial_analyst: 'bg-purple-50 text-purple-700 border border-purple-200',
}

export function Topbar() {
  const { user } = useAuthStore()
  const role = user?.role || 'dispatcher'
  const [dark, setDark] = useState(false)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  return (
    <header className="fixed top-0 left-[216px] right-0 h-[54px] z-20 bg-white dark:bg-card border-b border-border flex items-center px-6 gap-4">
      {/* Search */}
      <div className="flex flex-1 items-center gap-2 max-w-xs">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search..."
            className="w-full h-8 pl-8 pr-3 rounded-lg text-sm bg-page dark:bg-muted border border-border focus:outline-none focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400/50 transition-colors"
          />
        </div>
      </div>

      <div className="flex items-center gap-3 ml-auto">
        {/* Dark Mode Toggle */}
        <button
          onClick={() => setDark(d => !d)}
          className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          aria-label="Toggle dark mode"
        >
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Role Badge */}
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${ROLE_COLORS[role]}`}>
          {ROLE_LABELS[role] ?? role}
        </span>
      </div>
    </header>
  )
}
