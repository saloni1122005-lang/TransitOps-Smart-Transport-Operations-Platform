import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession, unauthorized } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const session = await getServerSession()
  if (!session) return unauthorized()

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')
  const type = searchParams.get('type')
  const search = searchParams.get('search')

  const where: Record<string, unknown> = {}
  if (status) where.status = status
  if (type) where.type = type
  if (search) {
    where.OR = [
      { regNumber: { contains: search } },
      { name: { contains: search } },
    ]
  }

  const vehicles = await prisma.vehicle.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  })
  return Response.json(vehicles)
}

export async function POST(request: NextRequest) {
  const session = await getServerSession()
  if (!session) return unauthorized()
  if (!['fleet_manager', 'dispatcher'].includes(session.role)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const { regNumber, name, type, maxLoad, odometer, cost } = body

  if (!regNumber || !name || !type || maxLoad == null || odometer == null || cost == null) {
    return Response.json({ error: 'All fields are required.' }, { status: 400 })
  }

  // Business rule 1: unique reg number
  const existing = await prisma.vehicle.findUnique({ where: { regNumber } })
  if (existing) {
    return Response.json({ error: 'Registration number already exists.' }, { status: 409 })
  }

  const vehicle = await prisma.vehicle.create({
    data: {
      regNumber,
      name,
      type,
      maxLoad: parseFloat(maxLoad),
      odometer: parseFloat(odometer),
      cost: parseFloat(cost),
      status: 'available',
    },
  })
  return Response.json(vehicle, { status: 201 })
}
