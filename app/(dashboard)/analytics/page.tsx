'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BarChart3, Download, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatCurrency, formatNumber } from '@/lib/utils'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

async function fetchAnalytics() {
  const res = await fetch('/api/analytics')
  if (!res.ok) throw new Error('Failed to load analytics')
  return res.json()
}

export default function AnalyticsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['analytics'], queryFn: fetchAnalytics, refetchInterval: 30000 })
  const [downloading, setDownloading] = useState(false)

  const exportCsv = () => {
    if (!data?.vehicleStats) return
    setDownloading(true)
    const rows = [
      ['Vehicle', 'Total Cost', 'ROI %'],
      ...data.vehicleStats.map((row: { regNumber: string; totalCost: number; roi: number }) => [row.regNumber, row.totalCost, row.roi]),
    ]
    const csv = rows.map(r => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'transitops-analytics.csv'
    link.click()
    URL.revokeObjectURL(url)
    setTimeout(() => setDownloading(false), 400)
  }

  const kpis = data?.kpis || {}
  const monthlyRevenue = data?.monthlyRevenue || []
  const vehicleStats = data?.vehicleStats || []

  return (
    <div className="animate-fade-in">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Reports & Analytics</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Track utilization, efficiency and return on fleet investments.</p>
        </div>
        <Button onClick={exportCsv} className="gap-2" disabled={downloading}>
          <Download className="h-4 w-4" />
          {downloading ? 'Exporting...' : 'Export CSV'}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-6">
        <div className="rounded-[10px] border border-border bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Fuel Efficiency</p>
          <p className="font-display text-2xl font-bold mt-1">{isLoading ? '—' : `${formatNumber(kpis.fuelEfficiency || 0, 2)} km/L`}</p>
        </div>
        <div className="rounded-[10px] border border-border bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Fleet Utilization</p>
          <p className="font-display text-2xl font-bold mt-1">{isLoading ? '—' : `${kpis.fleetUtilization || 0}%`}</p>
        </div>
        <div className="rounded-[10px] border border-border bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Revenue</p>
          <p className="font-display text-2xl font-bold mt-1">{isLoading ? '—' : formatCurrency(kpis.totalRevenue || 0)}</p>
        </div>
        <div className="rounded-[10px] border border-border bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Average Safety Score</p>
          <p className="font-display text-2xl font-bold mt-1">{isLoading ? '—' : `${kpis.avgSafety || 0}/100`}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.15fr_0.85fr] gap-4 mb-4">
        <div className="rounded-[10px] border border-border bg-white p-4">
          <h2 className="font-display font-semibold text-[15px] mb-3">Monthly Revenue</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="month" stroke="#6B7280" />
                <YAxis stroke="#6B7280" />
                <Tooltip />
                <Bar dataKey="revenue" fill="#F5A623" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[10px] border border-border bg-white p-4">
          <h2 className="font-display font-semibold text-[15px] mb-3">Operational Cost by Vehicle</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={vehicleStats} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid horizontal={false} stroke="#E5E7EB" />
                <XAxis type="number" stroke="#6B7280" />
                <YAxis dataKey="regNumber" type="category" width={80} stroke="#6B7280" />
                <Tooltip />
                <Bar dataKey="totalCost" radius={[0, 6, 6, 0]}>
                  {vehicleStats.map((row: { roi: number }, index: number) => (
                    <Cell key={`${row.roi}-${index}`} fill={row.roi >= 0 ? '#1E9E5A' : '#D3392F'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-[10px] border border-border bg-white shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-border/60">
          <h2 className="font-display font-semibold text-[15px]">Vehicle ROI</h2>
          <p className="text-xs text-muted-foreground mt-0.5">Revenue compared to acquisition cost</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead><tr><th>Vehicle</th><th>Total Cost</th><th>ROI %</th></tr></thead>
            <tbody>
              {vehicleStats.map((row: { id: string; regNumber: string; totalCost: number; roi: number }) => (
                <tr key={row.id}>
                  <td className="font-medium">{row.regNumber}</td>
                  <td className="font-mono text-sm">{formatCurrency(row.totalCost)}</td>
                  <td className={`font-mono text-sm font-semibold ${row.roi >= 0 ? 'text-green-600' : 'text-red-600'}`}>{row.roi}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
