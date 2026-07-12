'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Users, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { StatusBadge } from '@/components/common/StatusBadge'
import { useToast } from '@/hooks/use-toast'
import { formatDate, isLicenseExpired, daysUntilExpiry, LICENSE_CATEGORIES } from '@/lib/utils'
import { Driver } from '@/types'

async function fetchDrivers(search?: string) {
  const q = search ? `?search=${encodeURIComponent(search)}` : ''
  const res = await fetch(`/api/drivers${q}`)
  if (!res.ok) throw new Error('Failed')
  return res.json()
}

const EMPTY = { name: '', licenseNo: '', category: 'B', expiryDate: '', contact: '', safetyScore: '100' }

export default function DriversPage() {
  const qc = useQueryClient()
  const { toast } = useToast()
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')

  const { data: drivers = [], isLoading } = useQuery<Driver[]>({
    queryKey: ['drivers', search],
    queryFn: () => fetchDrivers(search),
  })

  const mutation = useMutation({
    mutationFn: async (data: typeof EMPTY) => {
      const res = await fetch('/api/drivers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['drivers'] })
      toast({ title: 'Driver registered', description: `${form.name} has been added.`, variant: 'success' })
      setOpen(false)
      setForm(EMPTY)
    },
    onError: (e: Error) => setError(e.message),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!form.name || !form.licenseNo || !form.expiryDate || !form.contact) {
      setError('All fields are required.')
      return
    }
    mutation.mutate(form)
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Drivers & Safety Profiles</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{drivers.length} driver{drivers.length !== 1 ? 's' : ''} on record</p>
        </div>
        <Button onClick={() => { setOpen(true); setError('') }} className="gap-2">
          <Plus className="h-4 w-4" />
          Add Driver
        </Button>
      </div>

      <div className="mb-4">
        <div className="relative max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Search by name or license..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>
      </div>

      <div className="rounded-[10px] border border-border bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="border-b border-border/60 bg-page/40">
                <th className="text-left">Name</th>
                <th className="text-left">License No.</th>
                <th className="text-left">Category</th>
                <th className="text-left">Expiry Date</th>
                <th className="text-left">Contact</th>
                <th className="text-center">Safety Score</th>
                <th className="text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className="border-b border-border/40">
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j}><div className="h-4 bg-muted rounded animate-pulse w-20" /></td>
                    ))}
                  </tr>
                ))
              ) : drivers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Users className="h-8 w-8 text-muted-foreground/40" />
                      <p className="text-sm text-muted-foreground">No drivers found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                drivers.map((d) => {
                  const expired = isLicenseExpired(d.expiryDate)
                  const days = daysUntilExpiry(d.expiryDate)
                  const expiringSoon = !expired && days <= 30

                  return (
                    <tr key={d.id}>
                      <td className="font-medium text-sm">{d.name}</td>
                      <td className="font-mono text-xs text-muted-foreground">{d.licenseNo}</td>
                      <td>
                        <span className="inline-flex items-center justify-center h-6 w-8 rounded bg-muted text-xs font-bold">{d.category}</span>
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          {expired && <AlertTriangle className="h-3.5 w-3.5 text-red-500 flex-shrink-0" />}
                          {expiringSoon && <AlertTriangle className="h-3.5 w-3.5 text-amber-500 flex-shrink-0" />}
                          <span
                            className={`text-xs font-mono ${expired ? 'text-red-600 font-semibold' : expiringSoon ? 'text-amber-600' : 'text-muted-foreground'}`}
                          >
                            {formatDate(d.expiryDate)}
                          </span>
                          {expiringSoon && (
                            <span className="text-xs text-amber-500">({days}d)</span>
                          )}
                        </div>
                      </td>
                      <td className="text-sm text-muted-foreground">{d.contact}</td>
                      <td className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <div
                            className="h-6 min-w-[2.5rem] rounded-md px-2 flex items-center justify-center text-xs font-bold"
                            style={{
                              backgroundColor: d.safetyScore >= 90 ? '#E7F6EE' : d.safetyScore >= 70 ? '#FEF6E4' : '#FBEAE9',
                              color: d.safetyScore >= 90 ? '#1E9E5A' : d.safetyScore >= 70 ? '#E07A1F' : '#D3392F',
                            }}
                          >
                            {d.safetyScore}
                          </div>
                        </div>
                      </td>
                      <td><StatusBadge status={d.status} /></td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Driver Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Register New Driver</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            {error && <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>}
            <div className="space-y-1.5">
              <Label>Full Name *</Label>
              <Input placeholder="James Mitchell" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>License Number *</Label>
                <Input placeholder="DL-2024-001" value={form.licenseNo} onChange={e => setForm(f => ({ ...f, licenseNo: e.target.value }))} className="font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label>Category *</Label>
                <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {LICENSE_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>License Expiry *</Label>
                <Input type="date" value={form.expiryDate} onChange={e => setForm(f => ({ ...f, expiryDate: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Safety Score</Label>
                <Input type="number" min="0" max="100" value={form.safetyScore} onChange={e => setForm(f => ({ ...f, safetyScore: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Contact Number *</Label>
              <Input placeholder="+1-555-0101" value={form.contact} onChange={e => setForm(f => ({ ...f, contact: e.target.value }))} />
            </div>
            <DialogFooter className="gap-2 mt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Saving...' : 'Add Driver'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
