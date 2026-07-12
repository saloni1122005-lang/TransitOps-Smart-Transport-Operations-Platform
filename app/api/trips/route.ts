import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession, unauthorized } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const session = await getServerSession()
  if (!session) return unauthorized()

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')

  const where: Record<string, unknown> = {}
  if (status) where.status = status

  const trips = await prisma.trip.findMany({
    where,
    include: {
      vehicle: { select: { id: true, regNumber: true, name: true, status: true, maxLoad: true } },
      driver:  { select: { id: true, name: true, status: true, expiryDate: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
  return Response.json(trips)
}

export async function POST(request: NextRequest) {
  const session = await getServerSession()
  if (!session) return unauthorized()
  if (!['fleet_manager', 'dispatcher'].includes(session.role)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const { source, destination, vehicleId, driverId, cargoWeight, distance, revenue } = body

  if (!source || !destination || cargoWeight == null || distance == null) {
    return Response.json({ error: 'Source, destination, cargo weight and distance are required.' }, { status: 400 })
  }

  const normalizedVehicleId = vehicleId || null
  const normalizedDriverId = driverId || null

  if (normalizedVehicleId) {
    const vehicle = await prisma.vehicle.findUnique({ where: { id: normalizedVehicleId } })
    if (!vehicle) return Response.json({ error: 'Vehicle not found.' }, { status: 404 })

    if (parseFloat(cargoWeight) > vehicle.maxLoad) {
      return Response.json({ error: `Cargo weight (${cargoWeight} kg) exceeds vehicle max load (${vehicle.maxLoad} kg).` }, { status: 422 })
    }
  }

  if (normalizedDriverId) {
    const driver = await prisma.driver.findUnique({ where: { id: normalizedDriverId } })
    if (!driver) return Response.json({ error: 'Driver not found.' }, { status: 404 })
  }

  const tripData: Record<string, unknown> = {
    source,
    destination,
    cargoWeight: parseFloat(cargoWeight),
    distance: parseFloat(distance),
    revenue: revenue ? parseFloat(revenue) : 0,
    status: 'draft',
  }

  if (normalizedVehicleId) {
    tripData.vehicleId = normalizedVehicleId
  }
  if (normalizedDriverId) {
    tripData.driverId = normalizedDriverId
  }

  const trip = await prisma.$transaction(async (tx) => {
    if (normalizedVehicleId || normalizedDriverId) {
      return tx.trip.create({
        data: tripData as Parameters<typeof tx.trip.create>[0]['data'],
        include: { vehicle: true, driver: true },
      })
    }

    const createdId = `trip_${Date.now()}`
    await tx.$executeRawUnsafe(
      `INSERT INTO Trip (id, source, destination, cargoWeight, distance, status, revenue, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
      createdId,
      source,
      destination,
      parseFloat(cargoWeight),
      parseFloat(distance),
      'draft',
      revenue ? parseFloat(revenue) : 0,
    )

    return tx.trip.findUniqueOrThrow({
      where: { id: createdId },
      include: { vehicle: true, driver: true },
    })
  })

  return Response.json(trip, { status: 201 })
}
