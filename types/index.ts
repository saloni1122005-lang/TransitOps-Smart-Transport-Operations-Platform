// ── Shared type definitions ──────────────────────────────────────────────

export type Role = 'fleet_manager' | 'dispatcher' | 'safety_officer' | 'financial_analyst'

export type VehicleStatus = 'available' | 'on_trip' | 'in_shop' | 'suspended' | 'retired'
export type DriverStatus  = 'available' | 'on_trip' | 'suspended'
export type TripStatus    = 'draft' | 'dispatched' | 'completed' | 'cancelled'
export type MaintStatus   = 'open' | 'closed'

export interface User {
  id: string
  email: string
  role: Role
}

export interface Vehicle {
  id: string
  regNumber: string
  name: string
  type: string
  maxLoad: number
  odometer: number
  cost: number
  status: VehicleStatus
  createdAt: string
  updatedAt: string
}

export interface Driver {
  id: string
  name: string
  licenseNo: string
  category: string
  expiryDate: string
  contact: string
  safetyScore: number
  status: DriverStatus
  createdAt: string
  updatedAt: string
}

export interface Trip {
  id: string
  source: string
  destination: string
  vehicleId?: string | null
  driverId?: string | null
  cargoWeight: number
  distance: number
  status: TripStatus
  fuelUsed?: number | null
  revenue: number
  finalOdometer?: number | null
  createdAt: string
  updatedAt: string
  vehicle?: Vehicle
  driver?: Driver
}

export interface MaintenanceLog {
  id: string
  vehicleId: string
  type: string
  cost: number
  status: MaintStatus
  date: string
  createdAt: string
  vehicle?: Vehicle
}

export interface FuelLog {
  id: string
  vehicleId: string
  liters: number
  cost: number
  date: string
  vehicle?: Vehicle
}

export interface Expense {
  id: string
  vehicleId: string
  type: string
  amount: number
  date: string
  vehicle?: Vehicle
}

// RBAC
export const ROLE_LABELS: Record<string, string> = {
  fleet_manager: 'Fleet Manager',
  dispatcher: 'Dispatcher',
  safety_officer: 'Safety Officer',
  financial_analyst: 'Financial Analyst',
}

export const MODULE_ACCESS: Record<string, Role[]> = {
  dashboard:   ['fleet_manager', 'dispatcher', 'safety_officer', 'financial_analyst'],
  vehicles:    ['fleet_manager', 'dispatcher'],
  drivers:     ['fleet_manager', 'dispatcher', 'safety_officer'],
  trips:       ['fleet_manager', 'dispatcher'],
  maintenance: ['fleet_manager'],
  fuel:        ['fleet_manager', 'financial_analyst'],
  analytics:   ['fleet_manager', 'safety_officer', 'financial_analyst'],
  settings:    ['fleet_manager'],
}

export function canAccess(role: Role, module: string): boolean {
  return MODULE_ACCESS[module]?.includes(role) ?? false
}
