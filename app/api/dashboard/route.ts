import { prisma } from '@/lib/prisma'
import { getServerSession, unauthorized } from '@/lib/auth'

export async function GET() {
  const session = await getServerSession()
  if (!session) return unauthorized()

  const [vehicles, drivers, trips] = await Promise.all([
    prisma.vehicle.findMany(),
    prisma.driver.findMany(),
    prisma.trip.findMany({ where: { status: { in: ['dispatched', 'draft'] } } }),
  ])

  const activeVehicles   = vehicles.filter(v => v.status !== 'retired').length
  const availableVeh     = vehicles.filter(v => v.status === 'available').length
  const inMaintenance    = vehicles.filter(v => v.status === 'in_shop').length
  const activeTrips      = trips.filter(t => t.status === 'dispatched').length
  const pendingTrips     = trips.filter(t => t.status === 'draft').length
  const driversOnDuty    = drivers.filter(d => d.status === 'on_trip').length
  const totalVeh         = vehicles.length || 1
  const fleetUtilization = Math.round((vehicles.filter(v => v.status === 'on_trip').length / totalVeh) * 100)

  const recentTrips = await prisma.trip.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: {
      vehicle: { select: { regNumber: true, name: true } },
      driver:  { select: { name: true } },
    },
  })

  return Response.json({
    kpis: {
      activeVehicles,
      availableVehicles: availableVeh,
      inMaintenance,
      activeTrips,
      pendingTrips,
      driversOnDuty,
      fleetUtilization,
    },
    recentTrips,
    vehicleStatus: vehicles.map(v => ({
      id: v.id,
      regNumber: v.regNumber,
      name: v.name,
      status: v.status,
      odometer: v.odometer,
    })),
  })
}
