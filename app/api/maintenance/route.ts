import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession, unauthorized } from '@/lib/auth'

export async function GET() {
  const session = await getServerSession()
  if (!session) return unauthorized()

  const logs = await prisma.maintenanceLog.findMany({
    include: { vehicle: { select: { id: true, regNumber: true, name: true, status: true } } },
    orderBy: { date: 'desc' },
  })
  return Response.json(logs)
}

export async function POST(request: NextRequest) {
  const session = await getServerSession()
  if (!session) return unauthorized()
  if (session.role !== 'fleet_manager') {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const { vehicleId, type, cost, date } = body

  if (!vehicleId || !type || cost == null) {
    return Response.json({ error: 'Vehicle, service type and cost are required.' }, { status: 400 })
  }

  const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } })
  if (!vehicle) return Response.json({ error: 'Vehicle not found.' }, { status: 404 })
  if (vehicle.status === 'on_trip') {
    return Response.json({ error: 'Vehicle is currently on a trip.' }, { status: 422 })
  }

  // Business rule 9: vehicle moves to in_shop
  const [log] = await prisma.$transaction([
    prisma.maintenanceLog.create({
      data: {
        vehicleId,
        type,
        cost: parseFloat(cost),
        date: date ? new Date(date) : new Date(),
        status: 'open',
      },
    }),
    prisma.vehicle.update({ where: { id: vehicleId }, data: { status: 'in_shop' } }),
  ])

  const result = await prisma.maintenanceLog.findUnique({
    where: { id: log.id },
    include: { vehicle: true },
  })
  return Response.json(result, { status: 201 })
}
