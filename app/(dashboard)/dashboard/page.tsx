'use client'

import { useQuery } from '@tanstack/react-query'
import {
  Truck, Users, Navigation, Clock, Activity, TrendingUp, Wrench
} from 'lucide-react'
import { KPICard } from '@/components/common/KPICard'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatDate } from '@/lib/utils'

async function fetchDashboard() {
  const res = await fetch('/api/dashboard')
  if (!res.ok) throw new Error('Failed to load')
  return res.json()
}

const MAX_ODOMETER = 130000

export default function DashboardPage() {
  const { data, isLoading } = useQuery({ queryKey: ['dashboard'], queryFn: fetchDashboard, refetchInterval: 30000 })

  const kpis = data?.kpis || {}
  const recentTrips = data?.recentTrips || []
  const vehicleStatus = data?.vehicleStatus || []

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Live snapshot of fleet, drivers and trip activity</p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
        <KPICard
          title="Active Vehicles"
          value={isLoading ? '—' : kpis.activeVehicles ?? 0}
          icon={Truck}
          iconBg="#FEF6E4"
          iconColor="#F5A623"
          className="col-span-1"
        />
        <KPICard
          title="Available"
          value={isLoading ? '—' : kpis.availableVehicles ?? 0}
          icon={Activity}
          iconBg="#E7F6EE"
          iconColor="#1E9E5A"
          className="col-span-1"
        />
        <KPICard
          title="In Maintenance"
          value={isLoading ? '—' : kpis.inMaintenance ?? 0}
          icon={Wrench}
          iconBg="#FCEEDD"
          iconColor="#E07A1F"
          className="col-span-1"
        />
        <KPICard
          title="Active Trips"
          value={isLoading ? '—' : kpis.activeTrips ?? 0}
          icon={Navigation}
          iconBg="#EAF0FE"
          iconColor="#2563EB"
          accent
          className="col-span-1"
        />
        <KPICard
          title="Pending Trips"
          value={isLoading ? '—' : kpis.pendingTrips ?? 0}
          icon={Clock}
          iconBg="#F3F4F6"
          iconColor="#6B7280"
          className="col-span-1"
        />
        <KPICard
          title="Drivers On Duty"
          value={isLoading ? '—' : kpis.driversOnDuty ?? 0}
          icon={Users}
          iconBg="#EAF0FE"
          iconColor="#2563EB"
          className="col-span-1"
        />
        <KPICard
          title="Fleet Utilization"
          value={isLoading ? '—' : `${kpis.fleetUtilization ?? 0}%`}
          icon={TrendingUp}
          iconBg="#FEF6E4"
          iconColor="#F5A623"
          accent
          className="col-span-1"
        />
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-[65%_35%] gap-4">
        {/* Recent Trips */}
        <div className="rounded-[10px] border border-border bg-white shadow-sm">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border/60">
            <div>
              <h2 className="font-display font-semibold text-[15px]">Recent Trips</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Latest 5 dispatched or completed trips</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full data-table">
              <thead>
                <tr className="border-b border-border/60">
                  <th className="text-left">Route</th>
                  <th className="text-left">Vehicle</th>
                  <th className="text-left">Driver</th>
                  <th className="text-left">Date</th>
                  <th className="text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 5 }).map((_, j) => (
                        <td key={j}><div className="h-4 bg-muted rounded animate-pulse w-24" /></td>
                      ))}
                    </tr>
                  ))
                ) : recentTrips.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center text-sm text-muted-foreground py-8">No trips yet</td>
                  </tr>
                ) : (
                  recentTrips.map((trip: {
                    id: string; source: string; destination: string; status: string; createdAt: string;
                    vehicle?: { regNumber: string }; driver?: { name: string }
                  }) => (
                    <tr key={trip.id}>
                      <td className="font-medium text-sm">
                        <span className="text-foreground">{trip.source}</span>
                        <span className="text-muted-foreground mx-1.5">→</span>
                        <span className="text-foreground">{trip.destination}</span>
                      </td>
                      <td className="font-mono text-xs text-muted-foreground">{trip.vehicle?.regNumber ?? '—'}</td>
                      <td className="text-sm">{trip.driver?.name ?? '—'}</td>
                      <td className="text-xs text-muted-foreground">{formatDate(trip.createdAt)}</td>
                      <td><StatusBadge status={trip.status} size="sm" /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Vehicle Status */}
        <div className="rounded-[10px] border border-border bg-white shadow-sm">
          <div className="px-5 py-4 border-b border-border/60">
            <h2 className="font-display font-semibold text-[15px]">Vehicle Status</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Odometer readings (max {(MAX_ODOMETER / 1000).toFixed(0)}k km)</p>
          </div>
          <div className="p-4 space-y-3">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="h-4 bg-muted rounded animate-pulse w-32" />
                  <div className="h-2 bg-muted rounded animate-pulse" />
                </div>
              ))
            ) : vehicleStatus.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No vehicles</p>
            ) : (
              vehicleStatus.map((v: { id: string; regNumber: string; name: string; status: string; odometer: number }) => {
                const pct = Math.min((v.odometer / MAX_ODOMETER) * 100, 100)
                const statusColors: Record<string, string> = {
                  available: '#1E9E5A', on_trip: '#2563EB', in_shop: '#E07A1F', suspended: '#D3392F', retired: '#D3392F'
                }
                const barColor = statusColors[v.status] || '#6B7280'

                return (
                  <div key={v.id}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-foreground">{v.regNumber}</span>
                        <StatusBadge status={v.status} size="sm" />
                      </div>
                      <span className="font-mono text-xs text-muted-foreground">{v.odometer.toLocaleString()} km</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted">
                      <div
                        className="h-1.5 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: barColor }}
                      />
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
