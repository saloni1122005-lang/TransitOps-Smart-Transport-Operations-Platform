import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession, unauthorized } from '@/lib/auth'

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession()
  if (!session) return unauthorized()
  if (!['fleet_manager', 'dispatcher'].includes(session.role)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const { action, vehicleId, driverId, finalOdometer, fuelUsed, revenue } = body

  const trip = await prisma.trip.findUnique({
    where: { id: params.id },
    include: { vehicle: true, driver: true },
  })
  if (!trip) return Response.json({ error: 'Trip not found.' }, { status: 404 })

  // ── DISPATCH ─────────────────────────────────────────────────────────────
  if (action === 'dispatch') {
    if (trip.status !== 'draft') {
      return Response.json({ error: 'Only draft trips can be dispatched.' }, { status: 422 })
    }

    const normalizedVehicleId = vehicleId || null
    const normalizedDriverId = driverId || null

    if (!normalizedVehicleId || !normalizedDriverId) {
      return Response.json({ error: 'Vehicle and driver are required to dispatch.' }, { status: 400 })
    }

    const vehicle = await prisma.vehicle.findUnique({ where: { id: normalizedVehicleId } })
    const driver  = await prisma.driver.findUnique({ where: { id: normalizedDriverId } })

    if (!vehicle) return Response.json({ error: 'Vehicle not found.' }, { status: 404 })
    if (!driver)  return Response.json({ error: 'Driver not found.' }, { status: 404 })

    // Business rules 2, 3, 4
    if (!['available'].includes(vehicle.status)) {
      return Response.json({ error: `Vehicle is ${vehicle.status} and cannot be dispatched.` }, { status: 422 })
    }
    if (!['available'].includes(driver.status)) {
      return Response.json({ error: `Driver is ${driver.status} and cannot be dispatched.` }, { status: 422 })
    }
    if (new Date(driver.expiryDate) < new Date()) {
      return Response.json({ error: 'Driver license is expired.' }, { status: 422 })
    }

    // Business rule 5: cargo check
    if (trip.cargoWeight > vehicle.maxLoad) {
      return Response.json({ error: `Cargo weight (${trip.cargoWeight} kg) exceeds vehicle max load (${vehicle.maxLoad} kg).` }, { status: 422 })
    }

    // Business rule 6: set vehicle + driver to on_trip
    await prisma.$transaction([
      prisma.vehicle.update({ where: { id: normalizedVehicleId }, data: { status: 'on_trip' } }),
      prisma.driver.update({ where: { id: normalizedDriverId }, data: { status: 'on_trip' } }),
      prisma.trip.update({
        where: { id: params.id },
        data: { status: 'dispatched', vehicleId: normalizedVehicleId, driverId: normalizedDriverId },
      }),
    ])

    const updated = await prisma.trip.findUnique({
      where: { id: params.id },
      include: { vehicle: true, driver: true },
    })
    return Response.json(updated)
  }

  // ── COMPLETE ──────────────────────────────────────────────────────────────
  if (action === 'complete') {
    if (trip.status !== 'dispatched') {
      return Response.json({ error: 'Only dispatched trips can be completed.' }, { status: 422 })
    }
    if (finalOdometer == null || fuelUsed == null) {
      return Response.json({ error: 'Final odometer and fuel consumed are required.' }, { status: 400 })
    }

    // Business rule 7: restore vehicle + driver
    const vehicleIdForCompletion = trip.vehicleId ?? null
    const driverIdForCompletion = trip.driverId ?? null

    await prisma.$transaction([
      ...(vehicleIdForCompletion
        ? [prisma.vehicle.update({
            where: { id: vehicleIdForCompletion },
            data: { status: 'available', odometer: parseFloat(finalOdometer) },
          })]
        : []),
      ...(driverIdForCompletion
        ? [prisma.driver.update({ where: { id: driverIdForCompletion }, data: { status: 'available' } })]
        : []),
      prisma.trip.update({
        where: { id: params.id },
        data: {
          status: 'completed',
          finalOdometer: parseFloat(finalOdometer),
          fuelUsed: parseFloat(fuelUsed),
          ...(revenue != null && { revenue: parseFloat(revenue) }),
        },
      }),
    ])

    // Auto-create fuel log from trip
    if (vehicleIdForCompletion) {
      await prisma.fuelLog.create({
        data: {
          vehicleId: vehicleIdForCompletion,
          liters: parseFloat(fuelUsed),
          cost: parseFloat(fuelUsed) * 1.5, // approx cost
          date: new Date(),
        },
      })
    }

    const updated = await prisma.trip.findUnique({
      where: { id: params.id },
      include: { vehicle: true, driver: true },
    })
    return Response.json(updated)
  }

  // ── CANCEL ────────────────────────────────────────────────────────────────
  if (action === 'cancel') {
    if (!['draft', 'dispatched'].includes(trip.status)) {
      return Response.json({ error: 'Trip cannot be cancelled.' }, { status: 422 })
    }

    await prisma.$transaction(async (tx) => {
      await tx.trip.update({ where: { id: params.id }, data: { status: 'cancelled' } })

      // Business rule 8: restore vehicle + driver if dispatched
      if (trip.status === 'dispatched' && trip.vehicleId) {
        await tx.vehicle.update({ where: { id: trip.vehicleId }, data: { status: 'available' } })
      }
      if (trip.status === 'dispatched' && trip.driverId) {
        await tx.driver.update({ where: { id: trip.driverId }, data: { status: 'available' } })
      }
    })

    const updated = await prisma.trip.findUnique({
      where: { id: params.id },
      include: { vehicle: true, driver: true },
    })
    return Response.json(updated)
  }

  return Response.json({ error: 'Invalid action.' }, { status: 400 })
}
