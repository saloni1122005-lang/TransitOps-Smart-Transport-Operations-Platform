import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession, unauthorized } from '@/lib/auth'

export async function GET() {
  const session = await getServerSession()
  if (!session) return unauthorized()

  const logs = await prisma.fuelLog.findMany({
    include: { vehicle: { select: { id: true, regNumber: true, name: true } } },
    orderBy: { date: 'desc' },
  })
  return Response.json(logs)
}

export async function POST(request: NextRequest) {
  const session = await getServerSession()
  if (!session) return unauthorized()
  if (!['fleet_manager', 'financial_analyst'].includes(session.role)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const { vehicleId, liters, cost, date } = body

  if (!vehicleId || liters == null || cost == null) {
    return Response.json({ error: 'Vehicle, liters and cost are required.' }, { status: 400 })
  }

  const log = await prisma.fuelLog.create({
    data: {
      vehicleId,
      liters: parseFloat(liters),
      cost: parseFloat(cost),
      date: date ? new Date(date) : new Date(),
    },
    include: { vehicle: { select: { id: true, regNumber: true, name: true } } },
  })
  return Response.json(log, { status: 201 })
}
