import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession, unauthorized } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const session = await getServerSession()
  if (!session) return unauthorized()

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')
  const search = searchParams.get('search')

  const where: Record<string, unknown> = {}
  if (status) where.status = status
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { licenseNo: { contains: search } },
    ]
  }

  const drivers = await prisma.driver.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  })
  return Response.json(drivers)
}

export async function POST(request: NextRequest) {
  const session = await getServerSession()
  if (!session) return unauthorized()
  if (!['fleet_manager', 'dispatcher', 'safety_officer'].includes(session.role)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const { name, licenseNo, category, expiryDate, contact, safetyScore } = body

  if (!name || !licenseNo || !category || !expiryDate || !contact) {
    return Response.json({ error: 'All fields are required.' }, { status: 400 })
  }

  const existing = await prisma.driver.findUnique({ where: { licenseNo } })
  if (existing) {
    return Response.json({ error: 'License number already exists.' }, { status: 409 })
  }

  const driver = await prisma.driver.create({
    data: {
      name,
      licenseNo,
      category,
      expiryDate: new Date(expiryDate),
      contact,
      safetyScore: safetyScore != null ? parseInt(safetyScore) : 100,
      status: 'available',
    },
  })
  return Response.json(driver, { status: 201 })
}
