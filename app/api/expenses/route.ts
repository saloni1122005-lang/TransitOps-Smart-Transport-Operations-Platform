import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession, unauthorized } from '@/lib/auth'

export async function GET() {
  const session = await getServerSession()
  if (!session) return unauthorized()

  const expenses = await prisma.expense.findMany({
    include: { vehicle: { select: { id: true, regNumber: true, name: true } } },
    orderBy: { date: 'desc' },
  })
  return Response.json(expenses)
}

export async function POST(request: NextRequest) {
  const session = await getServerSession()
  if (!session) return unauthorized()
  if (!['fleet_manager', 'financial_analyst'].includes(session.role)) {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const { vehicleId, type, amount, date } = body

  if (!vehicleId || !type || amount == null) {
    return Response.json({ error: 'Vehicle, type and amount are required.' }, { status: 400 })
  }

  const expense = await prisma.expense.create({
    data: {
      vehicleId,
      type,
      amount: parseFloat(amount),
      date: date ? new Date(date) : new Date(),
    },
    include: { vehicle: { select: { id: true, regNumber: true, name: true } } },
  })
  return Response.json(expense, { status: 201 })
}
