'use client'

import { Sidebar } from '@/components/layout/Sidebar'
import { Topbar } from '@/components/layout/Topbar'
import { useAuthStore } from '@/store/authStore'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, hydrateFromStorage } = useAuthStore()
  const router = useRouter()

  useEffect(() => {
    hydrateFromStorage()
    if (!user) {
      router.push('/login')
    }
  }, [user, router, hydrateFromStorage])

  if (!user) {
    return (
      <div className="flex h-screen items-center justify-center bg-page">
        <div className="flex items-center gap-3">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
          <span className="text-sm text-muted-foreground font-medium">Loading TransitOps...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-page dark:bg-background">
      <Sidebar />
      <Topbar />
      <main className="ml-[216px] pt-[54px] min-h-screen">
        <div className="p-[22px_26px]">
          {children}
        </div>
      </main>
    </div>
  )
}
