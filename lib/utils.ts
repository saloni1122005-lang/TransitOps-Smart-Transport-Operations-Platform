import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, isPast, differenceInDays } from 'date-fns'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatNumber(n: number, decimals = 0): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n)
}

export function formatDate(date: string | Date): string {
  return format(new Date(date), 'MMM dd, yyyy')
}

export function isLicenseExpired(expiryDate: string | Date): boolean {
  return isPast(new Date(expiryDate))
}

export function daysUntilExpiry(expiryDate: string | Date): number {
  return differenceInDays(new Date(expiryDate), new Date())
}

export const STATUS_COLORS: Record<string, { text: string; bg: string; dot: string }> = {
  available:  { text: '#1E9E5A', bg: '#E7F6EE', dot: '#1E9E5A' },
  on_trip:    { text: '#2563EB', bg: '#EAF0FE', dot: '#2563EB' },
  in_shop:    { text: '#E07A1F', bg: '#FCEEDD', dot: '#E07A1F' },
  suspended:  { text: '#D3392F', bg: '#FBEAE9', dot: '#D3392F' },
  retired:    { text: '#D3392F', bg: '#FBEAE9', dot: '#D3392F' },
  // Trip statuses
  draft:      { text: '#6B7280', bg: '#F3F4F6', dot: '#6B7280' },
  dispatched: { text: '#2563EB', bg: '#EAF0FE', dot: '#2563EB' },
  completed:  { text: '#1E9E5A', bg: '#E7F6EE', dot: '#1E9E5A' },
  cancelled:  { text: '#D3392F', bg: '#FBEAE9', dot: '#D3392F' },
  // Maintenance
  open:       { text: '#E07A1F', bg: '#FCEEDD', dot: '#E07A1F' },
  closed:     { text: '#1E9E5A', bg: '#E7F6EE', dot: '#1E9E5A' },
}

export function statusLabel(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
}

export const ROLE_LABELS: Record<string, string> = {
  fleet_manager: 'Fleet Manager',
  dispatcher: 'Dispatcher',
  safety_officer: 'Safety Officer',
  financial_analyst: 'Financial Analyst',
}

export const VEHICLE_TYPES = ['truck', 'van', 'pickup', 'trailer', 'tanker']
export const LICENSE_CATEGORIES = ['A', 'B', 'C', 'D', 'CE']
export const SERVICE_TYPES = ['oil_change', 'tire_replacement', 'brake_service', 'engine_repair', 'full_service', 'inspection', 'other']
export const EXPENSE_TYPES = ['toll', 'insurance', 'parking', 'fine', 'repair', 'other']
