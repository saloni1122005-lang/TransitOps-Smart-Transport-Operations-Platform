'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Truck, Hash } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { StatusBadge } from '@/components/common/StatusBadge'
import { useToast } from '@/hooks/use-toast'
import { formatCurrency, VEHICLE_TYPES } from '@/lib/utils'
import { Vehicle } from '@/types'

async function fetchVehicles(search?: string) {
  const q = search ? `?search=${encodeURIComponent(search)}` : ''
  const res = await fetch(`/api/vehicles${q}`)
  if (!res.ok) throw new Error('Failed')
  return res.json()
}

async function createVehicle(data: Record<string, unknown>) {
  const res = await fetch('/api/vehicles', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  const json = await res.json()
  if (!res.ok) throw new Error(json.error || 'Failed')
  return json
}

const EMPTY_FORM = { regNumber: '', name: '', type: 'truck', maxLoad: '', odometer: '', cost: '' }

export default function VehiclesPage() {
  const qc = useQueryClient()
  const { toast } = useToast()
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')

  const { data: vehicles = [], isLoading } = useQuery<Vehicle[]>({
    queryKey: ['vehicles', search],
    queryFn: () => fetchVehicles(search),
  })

  const mutation = useMutation({
    mutationFn: createVehicle,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vehicles'] })
      toast({ title: 'Vehicle added', description: `${form.regNumber} has been registered.`, variant: 'success' })
      setOpen(false)
      setForm(EMPTY_FORM)
      setError('')
    },
    onError: (e: Error) => setError(e.message),
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!form.regNumber || !form.name || !form.maxLoad || !form.odometer || !form.cost) {
      setError('All fields are required.')
      return
    }
    mutation.mutate(form)
  }

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Vehicle Registry</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {vehicles.length} vehicle{vehicles.length !== 1 ? 's' : ''} registered
          </p>
        </div>
        <Button onClick={() => { setOpen(true); setError('') }} className="gap-2">
          <Plus className="h-4 w-4" />
          Add Vehicle
        </Button>
      </div>

      {/* Search */}
      <div className="mb-4 flex items-center gap-2">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Search by reg number or name..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-[10px] border border-border bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="border-b border-border/60 bg-page/40">
                <th className="text-left">Reg Number</th>
                <th className="text-left">Name / Model</th>
                <th className="text-left">Type</th>
                <th className="text-right">Max Load</th>
                <th className="text-right">Odometer</th>
                <th className="text-right">Acquisition Cost</th>
                <th className="text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="border-b border-border/40">
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j}><div className="h-4 bg-muted rounded animate-pulse w-20" /></td>
                    ))}
                  </tr>
                ))
              ) : vehicles.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2">
                      <Truck className="h-8 w-8 text-muted-foreground/40" />
                      <p className="text-sm text-muted-foreground">No vehicles found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                vehicles.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <span className="font-mono text-sm font-semibold text-foreground flex items-center gap-1.5">
                        <Hash className="h-3 w-3 text-muted-foreground" />
                        {v.regNumber}
                      </span>
                    </td>
                    <td className="text-sm font-medium">{v.name}</td>
                    <td>
                      <span className="capitalize text-sm text-muted-foreground">{v.type}</span>
                    </td>
                    <td className="text-right font-mono text-sm">{v.maxLoad.toLocaleString()} kg</td>
                    <td className="text-right font-mono text-sm">{v.odometer.toLocaleString()} km</td>
                    <td className="text-right font-mono text-sm">{formatCurrency(v.cost)}</td>
                    <td><StatusBadge status={v.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Vehicle Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Vehicle</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            {error && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Registration Number *</Label>
                <Input
                  placeholder="TRK-001"
                  value={form.regNumber}
                  onChange={e => setForm(f => ({ ...f, regNumber: e.target.value }))}
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Vehicle Type *</Label>
                <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {VEHICLE_TYPES.map(t => (
                      <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Vehicle Name / Model *</Label>
              <Input
                placeholder="Volvo FH16"
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Max Load (kg) *</Label>
                <Input
                  type="number"
                  placeholder="18000"
                  value={form.maxLoad}
                  onChange={e => setForm(f => ({ ...f, maxLoad: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Odometer (km) *</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={form.odometer}
                  onChange={e => setForm(f => ({ ...f, odometer: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Acq. Cost ($) *</Label>
                <Input
                  type="number"
                  placeholder="45000"
                  value={form.cost}
                  onChange={e => setForm(f => ({ ...f, cost: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter className="gap-2 mt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? 'Adding...' : 'Add Vehicle'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
