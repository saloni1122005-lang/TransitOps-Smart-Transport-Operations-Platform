'use client'

import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Wrench, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { StatusBadge } from '@/components/common/StatusBadge'
import { useToast } from '@/hooks/use-toast'
import { formatCurrency, formatDate, SERVICE_TYPES } from '@/lib/utils'
import { MaintenanceLog, Vehicle } from '@/types'

async function fetchMaintenance() {
  const res = await fetch('/api/maintenance')
  if (!res.ok) throw new Error('Failed to load maintenance logs')
  return res.json()
}

async function fetchVehicles() {
  const res = await fetch('/api/vehicles')
  if (!res.ok) throw new Error('Failed to load vehicles')
  return res.json()
}

async function createMaintenance(data: Record<string, unknown>) {
  const res = await fetch('/api/maintenance', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  const json = await res.json()
  if (!res.ok) throw new Error(json.error || 'Failed to log maintenance')
  return json
}

async function closeMaintenance(id: string) {
  const res = await fetch(`/api/maintenance/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'close' }),
  })
  const json = await res.json()
  if (!res.ok) throw new Error(json.error || 'Failed to close maintenance')
  return json
}

const EMPTY_FORM = { vehicleId: '', type: 'oil_change', cost: '', date: '' }

export default function MaintenancePage() {
  const qc = useQueryClient()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')

  const { data: logs = [], isLoading } = useQuery<MaintenanceLog[]>({ queryKey: ['maintenance'], queryFn: fetchMaintenance })
  const { data: vehicles = [] } = useQuery<Vehicle[]>({ queryKey: ['vehicles-all'], queryFn: fetchVehicles })

  const createMutation = useMutation({
    mutationFn: createMaintenance,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast({ title: 'Maintenance logged', description: 'The vehicle has been moved to In Shop.', variant: 'success' })
      setOpen(false)
      setForm(EMPTY_FORM)
      setError('')
    },
    onError: (e: Error) => setError(e.message),
  })

  const closeMutation = useMutation({
    mutationFn: closeMaintenance,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['maintenance'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast({ title: 'Maintenance closed', description: 'The vehicle has been restored to service.', variant: 'success' })
    },
    onError: (e: Error) => setError(e.message),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!form.vehicleId || !form.type || !form.cost) {
      setError('Vehicle, service type and cost are required.')
      return
    }
    createMutation.mutate({ ...form, cost: Number(form.cost), date: form.date || new Date().toISOString() })
  }

  const availableVehicles = useMemo(() => vehicles.filter(v => v.status !== 'on_trip'), [vehicles])

  return (
    <div className="animate-fade-in">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Maintenance</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Track repairs and service events for your fleet.</p>
        </div>
        <Button onClick={() => { setOpen(true); setError('') }} className="gap-2">
          <Plus className="h-4 w-4" />
          Log Service
        </Button>
      </div>

      <div className="rounded-[10px] border border-border bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="border-b border-border/60 bg-page/40">
                <th className="text-left">Vehicle</th>
                <th className="text-left">Service Type</th>
                <th className="text-right">Cost</th>
                <th className="text-left">Date</th>
                <th className="text-left">Status</th>
                <th className="text-left">Action</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? Array.from({ length: 4 }).map((_, i) => <tr key={i}><td colSpan={6}><div className="h-4 bg-muted rounded animate-pulse" /></td></tr>) : logs.map(log => (
                <tr key={log.id}>
                  <td className="font-medium">{log.vehicle?.regNumber ?? '—'}</td>
                  <td className="capitalize text-sm">{log.type.replace(/_/g, ' ')}</td>
                  <td className="text-right font-mono text-sm">{formatCurrency(log.cost)}</td>
                  <td className="text-sm text-muted-foreground">{formatDate(log.date)}</td>
                  <td><StatusBadge status={log.status} /></td>
                  <td>
                    {log.status === 'open' ? (
                      <Button size="sm" variant="outline" onClick={() => closeMutation.mutate(log.id)} className="gap-2">
                        {closeMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wrench className="h-3.5 w-3.5" />}
                        Close
                      </Button>
                    ) : (
                      <span className="text-sm text-muted-foreground">Closed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Service</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            {error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
            <div className="space-y-1.5">
              <Label>Vehicle</Label>
              <Select value={form.vehicleId} onValueChange={v => setForm(f => ({ ...f, vehicleId: v }))}>
                <SelectTrigger><SelectValue placeholder="Choose a vehicle" /></SelectTrigger>
                <SelectContent>
                  {availableVehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.regNumber} • {v.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Service Type</Label>
              <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SERVICE_TYPES.map(value => <SelectItem key={value} value={value}>{value.replace(/_/g, ' ')}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Estimated Cost</Label>
                <Input type="number" value={form.cost} onChange={e => setForm(f => ({ ...f, cost: e.target.value }))} placeholder="1200" />
              </div>
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>{createMutation.isPending ? 'Saving...' : 'Log & Move to In Shop'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
