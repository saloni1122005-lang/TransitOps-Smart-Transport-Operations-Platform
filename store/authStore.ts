import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Role } from '@/types'

interface AuthState {
  user: { id: string; email: string; role: Role } | null
  setUser: (user: { id: string; email: string; role: Role } | null) => void
  logout: () => void
  hydrateFromStorage: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      hydrateFromStorage: () => {
        if (typeof window === 'undefined') return
        const stored = window.localStorage.getItem('transitops-auth')
        if (!stored) return
        try {
          const parsed = JSON.parse(stored)
          const persistedUser = parsed?.state?.user ?? null
          if (persistedUser) {
            set({ user: persistedUser })
          }
        } catch {
          // ignore malformed storage payload
        }
      },
      logout: () => {
        set({ user: null })
        fetch('/api/auth/logout', { method: 'POST' }).then(() => {
          window.location.href = '/login'
        })
      },
    }),
    {
      name: 'transitops-auth',
    }
  )
)
