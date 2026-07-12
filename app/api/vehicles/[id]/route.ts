import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession, unauthorized } from '@/lib/auth'

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession()
  if (!session) return unauthorized()

  const body = await request.json()
  const { regNumber, name, type, maxLoad, odometer, cost, status } = body

  // If reg number is changing, check uniqueness
  if (regNumber) {
    const existing = await prisma.vehicle.findFirst({
      where: { regNumber, NOT: { id: params.id } },
    })
    if (existing) {
      return Response.json({ error: 'Registration number already exists.' }, { status: 409 })
    }
  }

  const vehicle = await prisma.vehicle.update({
    where: { id: params.id },
    data: {
      ...(regNumber && { regNumber }),
      ...(name && { name }),
      ...(type && { type }),
      ...(maxLoad != null && { maxLoad: parseFloat(maxLoad) }),
      ...(odometer != null && { odometer: parseFloat(odometer) }),
      ...(cost != null && { cost: parseFloat(cost) }),
      ...(status && { status }),
    },
  })
  return Response.json(vehicle)
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession()
  if (!session) return unauthorized()
  if (session.role !== 'fleet_manager') {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  await prisma.vehicle.delete({ where: { id: params.id } })
  return Response.json({ ok: true })
}
