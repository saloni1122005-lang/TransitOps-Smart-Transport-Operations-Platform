import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession, unauthorized } from '@/lib/auth'

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession()
  if (!session) return unauthorized()

  const body = await request.json()

  const driver = await prisma.driver.update({
    where: { id: params.id },
    data: {
      ...(body.name && { name: body.name }),
      ...(body.licenseNo && { licenseNo: body.licenseNo }),
      ...(body.category && { category: body.category }),
      ...(body.expiryDate && { expiryDate: new Date(body.expiryDate) }),
      ...(body.contact && { contact: body.contact }),
      ...(body.safetyScore != null && { safetyScore: parseInt(body.safetyScore) }),
      ...(body.status && { status: body.status }),
    },
  })
  return Response.json(driver)
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession()
  if (!session) return unauthorized()
  if (session.role !== 'fleet_manager') {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  await prisma.driver.delete({ where: { id: params.id } })
  return Response.json({ ok: true })
}
