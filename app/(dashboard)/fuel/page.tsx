'use client'

import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Fuel, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { EXPENSE_TYPES, formatCurrency, formatDate } from '@/lib/utils'
import { Expense, FuelLog, MaintenanceLog, Vehicle } from '@/types'

async function fetchFuel() {
  const res = await fetch('/api/fuel')
  if (!res.ok) throw new Error('Failed to load fuel logs')
  return res.json()
}

async function fetchExpenses() {
  const res = await fetch('/api/expenses')
  if (!res.ok) throw new Error('Failed to load expenses')
  return res.json()
}

async function fetchMaintenance() {
  const res = await fetch('/api/maintenance')
  if (!res.ok) throw new Error('Failed to load maintenance')
  return res.json()
}

async function fetchVehicles() {
  const res = await fetch('/api/vehicles')
  if (!res.ok) throw new Error('Failed to load vehicles')
  return res.json()
}

async function createFuel(data: Record<string, unknown>) {
  const res = await fetch('/api/fuel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
  const json = await res.json()
  if (!res.ok) throw new Error(json.error || 'Failed to log fuel')
  return json
}

async function createExpense(data: Record<string, unknown>) {
  const res = await fetch('/api/expenses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
  const json = await res.json()
  if (!res.ok) throw new Error(json.error || 'Failed to log expense')
  return json
}

const EMPTY_FUEL = { vehicleId: '', liters: '', cost: '', date: '' }
const EMPTY_EXPENSE = { vehicleId: '', type: 'toll', amount: '', date: '' }

export default function FuelPage() {
  const qc = useQueryClient()
  const { toast } = useToast()
  const [fuelOpen, setFuelOpen] = useState(false)
  const [expenseOpen, setExpenseOpen] = useState(false)
  const [fuelForm, setFuelForm] = useState(EMPTY_FUEL)
  const [expenseForm, setExpenseForm] = useState(EMPTY_EXPENSE)
  const [error, setError] = useState('')

  const { data: fuelLogs = [], isLoading: fuelLoading } = useQuery<FuelLog[]>({ queryKey: ['fuel'], queryFn: fetchFuel })
  const { data: expenses = [] } = useQuery<Expense[]>({ queryKey: ['expenses'], queryFn: fetchExpenses })
  const { data: maintenanceLogs = [] } = useQuery<MaintenanceLog[]>({ queryKey: ['maintenance-summary'], queryFn: fetchMaintenance })
  const { data: vehicles = [] } = useQuery<Vehicle[]>({ queryKey: ['vehicles-all'], queryFn: fetchVehicles })

  const fuelMutation = useMutation({
    mutationFn: createFuel,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fuel'] })
      qc.invalidateQueries({ queryKey: ['analytics'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast({ title: 'Fuel logged', description: 'The fuel entry has been saved.', variant: 'success' })
      setFuelOpen(false)
      setFuelForm(EMPTY_FUEL)
      setError('')
    },
    onError: (e: Error) => setError(e.message),
  })

  const expenseMutation = useMutation({
    mutationFn: createExpense,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] })
      qc.invalidateQueries({ queryKey: ['analytics'] })
      toast({ title: 'Expense logged', description: 'The expense entry has been saved.', variant: 'success' })
      setExpenseOpen(false)
      setExpenseForm(EMPTY_EXPENSE)
      setError('')
    },
    onError: (e: Error) => setError(e.message),
  })

  const handleFuelSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!fuelForm.vehicleId || !fuelForm.liters || !fuelForm.cost) {
      setError('Vehicle, liters and cost are required.')
      return
    }
    fuelMutation.mutate({ ...fuelForm, liters: Number(fuelForm.liters), cost: Number(fuelForm.cost), date: fuelForm.date || new Date().toISOString() })
  }

  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!expenseForm.vehicleId || !expenseForm.type || !expenseForm.amount) {
      setError('Vehicle, type and amount are required.')
      return
    }
    expenseMutation.mutate({ ...expenseForm, amount: Number(expenseForm.amount), date: expenseForm.date || new Date().toISOString() })
  }

  const costSummary = useMemo(() => {
    const rows = vehicles.map(vehicle => {
      const fuelCost = fuelLogs.filter(log => log.vehicleId === vehicle.id).reduce((sum, log) => sum + log.cost, 0)
      const maintenanceCost = maintenanceLogs.filter(log => log.vehicleId === vehicle.id).reduce((sum, log) => sum + log.cost, 0)
      return { vehicle: vehicle.regNumber, fuelCost, maintenanceCost, total: fuelCost + maintenanceCost }
    })
    return rows
  }, [vehicles, fuelLogs, maintenanceLogs])

  return (
    <div className="animate-fade-in">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Fuel & Expense Management</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Monitor operating costs and fuel consumption across the fleet.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mb-4">
        <div className="rounded-[10px] border border-border bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border/60">
            <div>
              <h2 className="font-display font-semibold text-[15px]">Fuel Logs</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Recent fuel refuels</p>
            </div>
            <Button onClick={() => { setFuelOpen(true); setError('') }} className="gap-2">
              <Plus className="h-4 w-4" />
              Log Fuel
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full data-table">
              <thead><tr><th>Vehicle</th><th>Date</th><th>Liters</th><th>Cost</th></tr></thead>
              <tbody>
                {fuelLoading ? Array.from({ length: 3 }).map((_, i) => <tr key={i}><td colSpan={4}><div className="h-4 bg-muted rounded animate-pulse" /></td></tr>) : fuelLogs.map(log => <tr key={log.id}><td className="font-medium">{log.vehicle?.regNumber ?? '—'}</td><td className="text-sm text-muted-foreground">{formatDate(log.date)}</td><td className="font-mono text-sm">{log.liters.toLocaleString()}</td><td className="font-mono text-sm">{formatCurrency(log.cost)}</td></tr>)}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-[10px] border border-border bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border/60">
            <div>
              <h2 className="font-display font-semibold text-[15px]">Expense Logs</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Operational and maintenance expenses</p>
            </div>
            <Button onClick={() => { setExpenseOpen(true); setError('') }} className="gap-2">
              <Plus className="h-4 w-4" />
              Add Expense
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full data-table">
              <thead><tr><th>Vehicle</th><th>Type</th><th>Date</th><th>Amount</th></tr></thead>
              <tbody>
                {expenses.map(expense => <tr key={expense.id}><td className="font-medium">{expense.vehicle?.regNumber ?? '—'}</td><td className="capitalize text-sm">{expense.type}</td><td className="text-sm text-muted-foreground">{formatDate(expense.date)}</td><td className="font-mono text-sm">{formatCurrency(expense.amount)}</td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="rounded-[10px] border border-border bg-white shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-border/60">
          <h2 className="font-display font-semibold text-[15px]">Operational Cost Per Vehicle</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Fuel + maintenance cost overview</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead><tr><th>Vehicle</th><th>Fuel Cost</th><th>Maintenance Cost</th><th>Total</th></tr></thead>
            <tbody>
              {costSummary.map(row => <tr key={row.vehicle}><td className="font-medium">{row.vehicle}</td><td className="font-mono text-sm">{formatCurrency(row.fuelCost)}</td><td className="font-mono text-sm">{formatCurrency(row.maintenanceCost)}</td><td className="font-mono text-sm font-semibold">{formatCurrency(row.total)}</td></tr>)}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={fuelOpen} onOpenChange={setFuelOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Log Fuel</DialogTitle></DialogHeader>
          <form onSubmit={handleFuelSubmit} className="space-y-4 mt-2">
            {error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
            <div className="space-y-1.5">
              <Label>Vehicle</Label>
              <Select value={fuelForm.vehicleId} onValueChange={v => setFuelForm(f => ({ ...f, vehicleId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select vehicle" /></SelectTrigger>
                <SelectContent>{vehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.regNumber}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Liters</Label><Input type="number" value={fuelForm.liters} onChange={e => setFuelForm(f => ({ ...f, liters: e.target.value }))} placeholder="320" /></div>
              <div className="space-y-1.5"><Label>Cost</Label><Input type="number" value={fuelForm.cost} onChange={e => setFuelForm(f => ({ ...f, cost: e.target.value }))} placeholder="480" /></div>
            </div>
            <div className="space-y-1.5"><Label>Date</Label><Input type="date" value={fuelForm.date} onChange={e => setFuelForm(f => ({ ...f, date: e.target.value }))} /></div>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setFuelOpen(false)}>Cancel</Button><Button type="submit" disabled={fuelMutation.isPending}>{fuelMutation.isPending ? 'Saving...' : 'Save Fuel'}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={expenseOpen} onOpenChange={setExpenseOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Expense</DialogTitle></DialogHeader>
          <form onSubmit={handleExpenseSubmit} className="space-y-4 mt-2">
            {error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
            <div className="space-y-1.5">
              <Label>Vehicle</Label>
              <Select value={expenseForm.vehicleId} onValueChange={v => setExpenseForm(f => ({ ...f, vehicleId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select vehicle" /></SelectTrigger>
                <SelectContent>{vehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.regNumber}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Type</Label><Select value={expenseForm.type} onValueChange={v => setExpenseForm(f => ({ ...f, type: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{EXPENSE_TYPES.map(value => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1.5"><Label>Amount</Label><Input type="number" value={expenseForm.amount} onChange={e => setExpenseForm(f => ({ ...f, amount: e.target.value }))} placeholder="1800" /></div>
            </div>
            <div className="space-y-1.5"><Label>Date</Label><Input type="date" value={expenseForm.date} onChange={e => setExpenseForm(f => ({ ...f, date: e.target.value }))} /></div>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setExpenseOpen(false)}>Cancel</Button><Button type="submit" disabled={expenseMutation.isPending}>{expenseMutation.isPending ? 'Saving...' : 'Save Expense'}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
