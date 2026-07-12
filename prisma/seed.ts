import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding TransitOps database...')

  // ── Users ────────────────────────────────────────────────────────────────
  const hash = (p: string) => bcrypt.hashSync(p, 10)

  await prisma.user.upsert({
    where: { email: 'fleet@transitops.io' },
    update: {},
    create: { email: 'fleet@transitops.io', passwordHash: hash('password123'), role: 'fleet_manager' },
  })
  await prisma.user.upsert({
    where: { email: 'dispatch@transitops.io' },
    update: {},
    create: { email: 'dispatch@transitops.io', passwordHash: hash('password123'), role: 'dispatcher' },
  })
  await prisma.user.upsert({
    where: { email: 'safety@transitops.io' },
    update: {},
    create: { email: 'safety@transitops.io', passwordHash: hash('password123'), role: 'safety_officer' },
  })
  await prisma.user.upsert({
    where: { email: 'finance@transitops.io' },
    update: {},
    create: { email: 'finance@transitops.io', passwordHash: hash('password123'), role: 'financial_analyst' },
  })

  // ── Vehicles ─────────────────────────────────────────────────────────────
  const v1 = await prisma.vehicle.upsert({
    where: { regNumber: 'TRK-001' },
    update: {},
    create: { regNumber: 'TRK-001', name: 'Volvo FH16', type: 'truck', maxLoad: 18000, odometer: 85420, cost: 120000, status: 'available' },
  })
  const v2 = await prisma.vehicle.upsert({
    where: { regNumber: 'VAN-002' },
    update: {},
    create: { regNumber: 'VAN-002', name: 'Mercedes Sprinter', type: 'van', maxLoad: 1500, odometer: 42300, cost: 45000, status: 'on_trip' },
  })
  const v3 = await prisma.vehicle.upsert({
    where: { regNumber: 'TRL-003' },
    update: {},
    create: { regNumber: 'TRL-003', name: 'Scania R500 Trailer', type: 'trailer', maxLoad: 25000, odometer: 112500, cost: 180000, status: 'in_shop' },
  })
  const v4 = await prisma.vehicle.upsert({
    where: { regNumber: 'PKP-004' },
    update: {},
    create: { regNumber: 'PKP-004', name: 'Toyota Hilux', type: 'pickup', maxLoad: 1000, odometer: 28700, cost: 35000, status: 'available' },
  })
  const v5 = await prisma.vehicle.upsert({
    where: { regNumber: 'TNK-005' },
    update: {},
    create: { regNumber: 'TNK-005', name: 'DAF XF Tanker', type: 'tanker', maxLoad: 20000, odometer: 97600, cost: 155000, status: 'available' },
  })

  // ── Drivers ──────────────────────────────────────────────────────────────
  const d1 = await prisma.driver.upsert({
    where: { licenseNo: 'DL-2024-001' },
    update: {},
    create: {
      name: 'James Mitchell', licenseNo: 'DL-2024-001', category: 'CE',
      expiryDate: new Date('2026-08-15'), contact: '+1-555-0101', safetyScore: 98, status: 'available',
    },
  })
  const d2 = await prisma.driver.upsert({
    where: { licenseNo: 'DL-2023-045' },
    update: {},
    create: {
      name: 'Sarah Chen', licenseNo: 'DL-2023-045', category: 'B',
      expiryDate: new Date('2025-11-30'), contact: '+1-555-0202', safetyScore: 95, status: 'on_trip',
    },
  })
  const d3 = await prisma.driver.upsert({
    where: { licenseNo: 'DL-2022-089' },
    update: {},
    create: {
      name: 'Robert Torres', licenseNo: 'DL-2022-089', category: 'C',
      expiryDate: new Date('2024-03-01'), contact: '+1-555-0303', safetyScore: 72, status: 'suspended',
    },
  })
  const d4 = await prisma.driver.upsert({
    where: { licenseNo: 'DL-2024-112' },
    update: {},
    create: {
      name: 'Emily Davis', licenseNo: 'DL-2024-112', category: 'CE',
      expiryDate: new Date('2027-05-22'), contact: '+1-555-0404', safetyScore: 100, status: 'available',
    },
  })

  // ── Trips ────────────────────────────────────────────────────────────────
  await prisma.trip.create({
    data: {
      source: 'Chicago, IL', destination: 'Detroit, MI',
      vehicleId: v2.id, driverId: d2.id,
      cargoWeight: 1200, distance: 458, status: 'dispatched',
      revenue: 3200,
    },
  })
  await prisma.trip.create({
    data: {
      source: 'New York, NY', destination: 'Philadelphia, PA',
      vehicleId: v1.id, driverId: d1.id,
      cargoWeight: 8500, distance: 142, status: 'completed',
      fuelUsed: 68, revenue: 5400, finalOdometer: 85562,
    },
  })
  await prisma.trip.create({
    data: {
      source: 'Los Angeles, CA', destination: 'Las Vegas, NV',
      vehicleId: v4.id, driverId: d4.id,
      cargoWeight: 750, distance: 280, status: 'draft',
      revenue: 0,
    },
  })

  // ── Maintenance Logs ─────────────────────────────────────────────────────
  await prisma.maintenanceLog.create({
    data: {
      vehicleId: v3.id, type: 'engine_repair', cost: 4800, status: 'open',
      date: new Date('2026-07-05'),
    },
  })
  await prisma.maintenanceLog.create({
    data: {
      vehicleId: v1.id, type: 'tire_replacement', cost: 1200, status: 'closed',
      date: new Date('2026-06-20'),
    },
  })

  // ── Fuel Logs ─────────────────────────────────────────────────────────────
  await prisma.fuelLog.create({ data: { vehicleId: v1.id, liters: 320, cost: 480, date: new Date('2026-07-08') } })
  await prisma.fuelLog.create({ data: { vehicleId: v2.id, liters: 85, cost: 127.5, date: new Date('2026-07-09') } })
  await prisma.fuelLog.create({ data: { vehicleId: v5.id, liters: 550, cost: 825, date: new Date('2026-07-10') } })

  // ── Expenses ──────────────────────────────────────────────────────────────
  await prisma.expense.create({ data: { vehicleId: v1.id, type: 'toll', amount: 240, date: new Date('2026-07-08') } })
  await prisma.expense.create({ data: { vehicleId: v4.id, type: 'insurance', amount: 1800, date: new Date('2026-07-01') } })

  console.log('✅ Seed complete!')
  console.log('')
  console.log('Demo accounts:')
  console.log('  fleet@transitops.io     / password123  (Fleet Manager)')
  console.log('  dispatch@transitops.io  / password123  (Dispatcher)')
  console.log('  safety@transitops.io    / password123  (Safety Officer)')
  console.log('  finance@transitops.io   / password123  (Financial Analyst)')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
