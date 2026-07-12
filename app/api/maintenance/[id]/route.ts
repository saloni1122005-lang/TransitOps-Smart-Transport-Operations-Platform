import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession, unauthorized } from '@/lib/auth'

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession()
  if (!session) return unauthorized()
  if (session.role !== 'fleet_manager') {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const { action } = body

  if (action === 'close') {
    const log = await prisma.maintenanceLog.findUnique({
      where: { id: params.id },
      include: { vehicle: true },
    })
    if (!log) return Response.json({ error: 'Log not found.' }, { status: 404 })
    if (log.status === 'closed') return Response.json({ error: 'Already closed.' }, { status: 422 })

    // Business rule 10: restore to available unless retired
    const newVehicleStatus = log.vehicle.status === 'retired' ? 'retired' : 'available'

    await prisma.$transaction([
      prisma.maintenanceLog.update({ where: { id: params.id }, data: { status: 'closed' } }),
      prisma.vehicle.update({ where: { id: log.vehicleId }, data: { status: newVehicleStatus } }),
    ])

    const updated = await prisma.maintenanceLog.findUnique({
      where: { id: params.id },
      include: { vehicle: true },
    })
    return Response.json(updated)
  }

  return Response.json({ error: 'Invalid action.' }, { status: 400 })
}
