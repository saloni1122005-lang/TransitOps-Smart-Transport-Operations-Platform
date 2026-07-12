'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Zap, ChevronRight, AlertCircle, Eye, EyeOff, Truck } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { Role } from '@/types'

const ROLES: { value: Role; label: string; desc: string }[] = [
  { value: 'fleet_manager',     label: 'Fleet Manager',      desc: 'Full platform access' },
  { value: 'dispatcher',        label: 'Dispatcher',         desc: 'Vehicles, drivers & trips' },
  { value: 'safety_officer',    label: 'Safety Officer',     desc: 'Drivers & analytics' },
  { value: 'financial_analyst', label: 'Financial Analyst',  desc: 'Fuel, expenses & analytics' },
]

export default function LoginPage() {
  const router = useRouter()
  const setUser = useAuthStore(s => s.setUser)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('fleet_manager')
  const [remember, setRemember] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!email || !password) {
      setError('Please fill in all fields.')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role }),
      })

      let data: { error?: string; user?: { id: string; email: string; role: Role } } | null = null
      const text = await res.text()

      if (text) {
        try {
          data = JSON.parse(text)
        } catch {
          setError('The server returned an invalid response. Please try again.')
          return
        }
      }

      if (!res.ok) {
        setError(data?.error || 'Invalid credentials. Please try again.')
        return
      }

      if (!data?.user) {
        setError('Login failed. Please try again.')
        return
      }

      setUser({ id: data.user.id, email: data.user.email, role: data.user.role })
      router.push('/dashboard')
    } catch (err) {
      console.error(err)
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-screen">
      {/* ── Left Panel 42% ─────────────────────────────────────────────── */}
      <div
        className="hidden lg:flex w-[42%] flex-col justify-between p-10"
        style={{ backgroundColor: '#0B0F14' }}
      >
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-amber-400 flex items-center justify-center">
            <Zap className="h-5 w-5 text-[#0B0F14]" strokeWidth={2.5} />
          </div>
          <span className="font-display font-bold text-white text-xl">TransitOps</span>
        </div>

        {/* Hero */}
        <div>
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/10 border border-amber-400/20">
            <Truck className="h-8 w-8 text-amber-400" strokeWidth={1.5} />
          </div>
          <h1 className="font-display text-3xl font-bold text-white leading-tight mb-3">
            One login,<br />four roles.
          </h1>
          <p className="text-white/40 text-sm mb-8 leading-relaxed">
            Enterprise-grade fleet management for modern logistics teams.
          </p>

          {/* Role list */}
          <div className="space-y-2.5">
            {ROLES.map(r => (
              <button
                key={r.value}
                type="button"
                onClick={() => setRole(r.value)}
                className={`w-full flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-all duration-150 ${role === r.value ? 'bg-white/[0.07] border border-amber-400/30' : 'border border-white/[0.04] hover:bg-white/[0.04]'}`}
              >
                <ChevronRight className={`h-4 w-4 flex-shrink-0 ${role === r.value ? 'text-amber-400' : 'text-white/20'}`} />
                <div>
                  <p className={`text-sm font-semibold ${role === r.value ? 'text-amber-400' : 'text-white/60'}`}>{r.label}</p>
                  <p className="text-xs text-white/30">{r.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Version */}
        <div className="font-mono text-xs text-white/20">
          transitops@v1.0.0 · build 2026.07
        </div>
      </div>

      {/* ── Right Panel 58% ─────────────────────────────────────────────── */}
      <div className="flex flex-1 items-center justify-center p-8" style={{ backgroundColor: '#F4F6F8' }}>
        <div className="w-full max-w-[340px]">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="h-8 w-8 rounded-lg bg-amber-400 flex items-center justify-center">
              <Zap className="h-4 w-4 text-[#0B0F14]" strokeWidth={2.5} />
            </div>
            <span className="font-display font-bold text-xl">TransitOps</span>
          </div>

          <h2 className="font-display text-2xl font-bold text-foreground mb-1.5">Welcome back</h2>
          <p className="text-sm text-muted-foreground mb-7">Sign in to your fleet operations dashboard</p>

          {error && (
            <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="fleet@transitops.io"
                className="flex h-10 w-full rounded-xl border border-border bg-white px-3.5 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-amber-400/60 focus:border-amber-400 transition-colors"
                autoComplete="email"
              />
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="flex h-10 w-full rounded-xl border border-border bg-white px-3.5 pr-10 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-amber-400/60 focus:border-amber-400 transition-colors"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Role */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-foreground">Sign in as</label>
              <select
                value={role}
                onChange={e => setRole(e.target.value as Role)}
                className="flex h-10 w-full rounded-xl border border-border bg-white px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/60 focus:border-amber-400 transition-colors"
              >
                {ROLES.map(r => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>

            {/* Remember + Forgot */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={e => setRemember(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-amber-400"
                />
                Remember me
              </label>
              <button type="button" className="text-sm text-amber-500 hover:text-amber-600 font-medium transition-colors">
                Forgot password?
              </button>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 rounded-xl bg-amber-400 font-bold text-sm text-[#0B0F14] hover:bg-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-offset-2 transition-all duration-150 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading && <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#0B0F14]/30 border-t-[#0B0F14]" />}
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Demo hint */}
          <div className="mt-6 rounded-xl border border-border bg-white p-3.5">
            
          </div>
        </div>
      </div>
    </div>
  )
}
