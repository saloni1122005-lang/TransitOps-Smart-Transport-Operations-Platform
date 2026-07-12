'use client'

import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Loader2, Navigation, Plus, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { StatusBadge } from '@/components/common/StatusBadge'
import { useToast } from '@/hooks/use-toast'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Driver, Trip, Vehicle } from '@/types'

async function fetchTrips() {
  const res = await fetch('/api/trips')
  if (!res.ok) throw new Error('Failed to load trips')
  return res.json()
}

async function fetchVehicles() {
  const res = await fetch('/api/vehicles')
  if (!res.ok) throw new Error('Failed to load vehicles')
  return res.json()
}

async function fetchDrivers() {
  const res = await fetch('/api/drivers')
  if (!res.ok) throw new Error('Failed to load drivers')
  return res.json()
}

async function createTrip(data: Record<string, unknown>) {
  const res = await fetch('/api/trips', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })

  const text = await res.text()
  let json: Record<string, unknown> | null = null
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>
    } catch {
      throw new Error('The server returned an invalid response. Please try again.')
    }
  }

  if (!res.ok) throw new Error((json?.error as string) || 'Failed to create trip')
  return json
}

async function updateTrip(id: string, body: Record<string, unknown>) {
  const res = await fetch(`/api/trips/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  const text = await res.text()
  let json: Record<string, unknown> | null = null
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>
    } catch {
      throw new Error('The server returned an invalid response. Please try again.')
    }
  }

  if (!res.ok) throw new Error((json?.error as string) || 'Trip update failed')
  return json
}

const EMPTY_FORM = {
  source: '',
  destination: '',
  cargoWeight: '',
  distance: '',
  revenue: '0',
}

export default function TripsPage() {
  const qc = useQueryClient()
  const { toast } = useToast()
  const [form, setForm] = useState(EMPTY_FORM)
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null)
  const [dispatchVehicleId, setDispatchVehicleId] = useState('')
  const [dispatchDriverId, setDispatchDriverId] = useState('')
  const [completeOdometer, setCompleteOdometer] = useState('')
  const [completeFuel, setCompleteFuel] = useState('')
  const [error, setError] = useState('')

  const { data: trips = [], isLoading } = useQuery<Trip[]>({ queryKey: ['trips'], queryFn: fetchTrips })
  const { data: vehicles = [] } = useQuery<Vehicle[]>({ queryKey: ['vehicles-all'], queryFn: fetchVehicles })
  const { data: drivers = [] } = useQuery<Driver[]>({ queryKey: ['drivers-all'], queryFn: fetchDrivers })

  const availableVehicles = useMemo(() => vehicles.filter(v => v.status === 'available'), [vehicles])
  const availableDrivers = useMemo(() => drivers.filter(d => d.status === 'available' && new Date(d.expiryDate) >= new Date()), [drivers])

  useEffect(() => {
    if (!selectedTripId && trips[0]) {
      setSelectedTripId(trips[0].id)
    }
  }, [selectedTripId, trips])

  const selectedTrip = trips.find(t => t.id === selectedTripId) ?? null

  const createMutation = useMutation({
    mutationFn: createTrip,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trips'] })
      toast({ title: 'Draft saved', description: 'The trip has been created as a draft.', variant: 'success' })
      setForm(EMPTY_FORM)
      setError('')
    },
    onError: (e: Error) => setError(e.message),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) => updateTrip(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trips'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast({ title: 'Trip updated', description: 'The trip status has been changed.', variant: 'success' })
      setDispatchVehicleId('')
      setDispatchDriverId('')
      setCompleteOdometer('')
      setCompleteFuel('')
      setError('')
    },
    onError: (e: Error) => setError(e.message),
  })

  const handleCreateDraft = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!form.source || !form.destination || !form.cargoWeight || !form.distance) {
      setError('Please fill in the required trip fields.')
      return
    }
    createMutation.mutate({ ...form, cargoWeight: Number(form.cargoWeight), distance: Number(form.distance), revenue: Number(form.revenue) })
  }

  const handleDispatch = () => {
    if (!selectedTrip) {
      setError('Select a draft trip to dispatch.')
      return
    }
    setError('')
    updateMutation.mutate({ id: selectedTrip.id, body: { action: 'dispatch', vehicleId: dispatchVehicleId, driverId: dispatchDriverId } })
  }

  const handleComplete = () => {
    if (!selectedTrip) return
    setError('')
    updateMutation.mutate({ id: selectedTrip.id, body: { action: 'complete', finalOdometer: Number(completeOdometer), fuelUsed: Number(completeFuel), revenue: Number(selectedTrip.revenue || 0) } })
  }

  const handleCancel = () => {
    if (!selectedTrip) return
    setError('')
    updateMutation.mutate({ id: selectedTrip.id, body: { action: 'cancel' } })
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">Trip Dispatcher</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Dispatch trips, manage draft loads and close completed runs.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.05fr_0.95fr] gap-4">
        <div className="rounded-[10px] border border-border bg-white shadow-sm">
          <div className="border-b border-border/60 px-5 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-semibold text-[15px]">Load Board</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Select a draft trip to dispatch it.</p>
              </div>
              <div className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-700">{trips.length} trips</div>
            </div>
          </div>
          <div className="divide-y divide-border/60">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => <div key={i} className="p-4 h-20 animate-pulse bg-muted/30" />)
            ) : trips.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">No trips found.</div>
            ) : (
              trips.map(trip => (
                <button key={trip.id} type="button" onClick={() => setSelectedTripId(trip.id)} className={`w-full p-4 text-left transition-colors ${selectedTripId === trip.id ? 'bg-amber-50/70' : 'hover:bg-muted/30'}`}>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-foreground">{trip.source} → {trip.destination}</p>
                      <p className="text-xs text-muted-foreground mt-1">{trip.vehicle?.regNumber ?? 'Unassigned'} • {trip.driver?.name ?? 'Unassigned'}</p>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={trip.status} size="sm" />
                      <p className="text-[11px] text-muted-foreground mt-1">{formatDate(trip.createdAt)}</p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-[10px] border border-border bg-white shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4">
              <Navigation className="h-4 w-4 text-amber-500" />
              <h2 className="font-display font-semibold text-[15px]">Trip Form</h2>
            </div>
            {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
            <form onSubmit={handleCreateDraft} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Source</Label>
                  <Input value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))} placeholder="New York" />
                </div>
                <div className="space-y-1.5">
                  <Label>Destination</Label>
                  <Input value={form.destination} onChange={e => setForm(f => ({ ...f, destination: e.target.value }))} placeholder="Boston" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Cargo Weight (kg)</Label>
                  <Input type="number" value={form.cargoWeight} onChange={e => setForm(f => ({ ...f, cargoWeight: e.target.value }))} placeholder="450" />
                </div>
                <div className="space-y-1.5">
                  <Label>Planned Distance (km)</Label>
                  <Input type="number" value={form.distance} onChange={e => setForm(f => ({ ...f, distance: e.target.value }))} placeholder="280" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Revenue</Label>
                <Input type="number" value={form.revenue} onChange={e => setForm(f => ({ ...f, revenue: e.target.value }))} placeholder="0" />
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={createMutation.isPending} className="gap-2">
                  {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  Save as Draft
                </Button>
              </div>
            </form>
          </div>

          <div className="rounded-[10px] border border-border bg-white shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold text-[15px]">Dispatch Controls</h3>
              {selectedTrip && <StatusBadge status={selectedTrip.status} size="sm" />}
            </div>
            {selectedTrip ? (
              <div className="space-y-4">
                <div className="rounded-lg border border-border/70 bg-page/40 p-3 text-sm">
                  <p className="font-semibold text-foreground">{selectedTrip.source} → {selectedTrip.destination}</p>
                  <p className="text-muted-foreground mt-1">Cargo {selectedTrip.cargoWeight} kg • {selectedTrip.distance} km • Revenue {formatCurrency(selectedTrip.revenue)}</p>
                </div>
                <div className="grid gap-3">
                  <div className="space-y-1.5">
                    <Label>Vehicle</Label>
                    <Select value={dispatchVehicleId} onValueChange={setDispatchVehicleId}>
                      <SelectTrigger><SelectValue placeholder="Select available vehicle" /></SelectTrigger>
                      <SelectContent>
                        {availableVehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.regNumber} • {v.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Driver</Label>
                    <Select value={dispatchDriverId} onValueChange={setDispatchDriverId}>
                      <SelectTrigger><SelectValue placeholder="Select available driver" /></SelectTrigger>
                      <SelectContent>
                        {availableDrivers.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" onClick={handleDispatch} disabled={updateMutation.isPending || selectedTrip.status !== 'draft'} className="gap-2">
                    {updateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    Dispatch
                  </Button>
                  <Button type="button" variant="outline" onClick={handleCancel} disabled={updateMutation.isPending} className="gap-2">
                    {updateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                    Cancel Trip
                  </Button>
                </div>
                {selectedTrip.status === 'dispatched' && (
                  <div className="space-y-3 rounded-lg border border-border/70 bg-page/40 p-3">
                    <div className="space-y-1.5">
                      <Label>Final Odometer</Label>
                      <Input type="number" value={completeOdometer} onChange={e => setCompleteOdometer(e.target.value)} placeholder="125000" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Fuel Consumed (L)</Label>
                      <Input type="number" value={completeFuel} onChange={e => setCompleteFuel(e.target.value)} placeholder="78" />
                    </div>
                    <Button type="button" onClick={handleComplete} disabled={updateMutation.isPending} className="gap-2">
                      {updateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                      Complete Trip
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Select a trip.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
