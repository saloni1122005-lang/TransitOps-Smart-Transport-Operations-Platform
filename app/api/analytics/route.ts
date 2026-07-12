import { prisma } from '@/lib/prisma'
import { getServerSession, unauthorized } from '@/lib/auth'

export async function GET() {
  const session = await getServerSession()
  if (!session) return unauthorized()

  const [vehicles, drivers, trips, fuelLogs, maintenanceLogs, expenses] = await Promise.all([
    prisma.vehicle.findMany(),
    prisma.driver.findMany(),
    prisma.trip.findMany({ where: { status: 'completed' } }),
    prisma.fuelLog.findMany(),
    prisma.maintenanceLog.findMany({ where: { status: 'closed' } }),
    prisma.expense.findMany(),
  ])

  // ── KPIs ──────────────────────────────────────────────────────────────────
  const totalFuelLiters = fuelLogs.reduce((s, f) => s + f.liters, 0)
  const totalFuelCost   = fuelLogs.reduce((s, f) => s + f.cost, 0)
  const totalDistance   = trips.reduce((s, t) => s + t.distance, 0)
  const fuelEfficiency  = totalDistance > 0 ? +(totalDistance / (totalFuelLiters || 1)).toFixed(2) : 0
  const totalVeh        = vehicles.length || 1
  const onTrip          = vehicles.filter(v => v.status === 'on_trip').length
  const fleetUtil       = Math.round((onTrip / totalVeh) * 100)
  const totalRevenue    = trips.reduce((s, t) => s + t.revenue, 0)
  const avgSafety       = drivers.length > 0 ? Math.round(drivers.reduce((s, d) => s + d.safetyScore, 0) / drivers.length) : 0

  // ── Monthly Revenue (last 6 months) ──────────────────────────────────────
  const now = new Date()
  const months: { month: string; revenue: number; cost: number }[] = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const next = new Date(now.getFullYear(), now.getMonth() - i + 1, 1)
    const label = d.toLocaleString('en-US', { month: 'short' })

    const rev = trips
      .filter(t => new Date(t.createdAt) >= d && new Date(t.createdAt) < next)
      .reduce((s, t) => s + t.revenue, 0)

    const fuelMonth = fuelLogs
      .filter(f => new Date(f.date) >= d && new Date(f.date) < next)
      .reduce((s, f) => s + f.cost, 0)
    const maintMonth = maintenanceLogs
      .filter(m => new Date(m.date) >= d && new Date(m.date) < next)
      .reduce((s, m) => s + m.cost, 0)

    months.push({ month: label, revenue: rev, cost: fuelMonth + maintMonth })
  }

  // ── Per-vehicle costs ─────────────────────────────────────────────────────
  const vehicleStats = vehicles.map(v => {
    const vFuel  = fuelLogs.filter(f => f.vehicleId === v.id).reduce((s, f) => s + f.cost, 0)
    const vMaint = maintenanceLogs.filter(m => m.vehicleId === v.id).reduce((s, m) => s + m.cost, 0)
    const vExp   = expenses.filter(e => e.vehicleId === v.id).reduce((s, e) => s + e.amount, 0)
    const vRev   = trips.filter(t => t.vehicleId === v.id).reduce((s, t) => s + t.revenue, 0)
    const totalCost = vFuel + vMaint + vExp
    const roi = v.cost > 0 ? +((vRev - totalCost) / v.cost * 100).toFixed(1) : 0

    return {
      id: v.id,
      regNumber: v.regNumber,
      name: v.name,
      fuelCost: vFuel,
      maintCost: vMaint,
      expenseCost: vExp,
      totalCost,
      revenue: vRev,
      acquisitionCost: v.cost,
      roi,
    }
  })

  return Response.json({
    kpis: { fuelEfficiency, fleetUtilization: fleetUtil, totalRevenue, avgSafety },
    monthlyRevenue: months,
    vehicleStats,
  })
}
