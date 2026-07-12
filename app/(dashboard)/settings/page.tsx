'use client'

import { useEffect, useState } from 'react'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'

const MODULES = ['Dashboard', 'Vehicles', 'Drivers', 'Trips', 'Maintenance', 'Fuel', 'Analytics']
const ROLES = [
  { key: 'fleet_manager', label: 'Fleet Manager' },
  { key: 'dispatcher', label: 'Dispatcher' },
  { key: 'safety_officer', label: 'Safety Officer' },
  { key: 'financial_analyst', label: 'Financial Analyst' },
] as const

const DEFAULT_PERMISSIONS = {
  Dashboard: { fleet_manager: true, dispatcher: true, safety_officer: true, financial_analyst: true },
  Vehicles: { fleet_manager: true, dispatcher: true, safety_officer: false, financial_analyst: false },
  Drivers: { fleet_manager: true, dispatcher: true, safety_officer: true, financial_analyst: false },
  Trips: { fleet_manager: true, dispatcher: true, safety_officer: false, financial_analyst: false },
  Maintenance: { fleet_manager: true, dispatcher: false, safety_officer: false, financial_analyst: false },
  Fuel: { fleet_manager: true, dispatcher: false, safety_officer: false, financial_analyst: true },
  Analytics: { fleet_manager: true, dispatcher: false, safety_officer: true, financial_analyst: true },
}

export default function SettingsPage() {
  const { toast } = useToast()
  const [permissions, setPermissions] = useState(DEFAULT_PERMISSIONS)

  useEffect(() => {
    const saved = window.localStorage.getItem('transitops-permissions')
    if (saved) {
      try {
        setPermissions(JSON.parse(saved))
      } catch {
        // ignore
      }
    }
  }, [])

  const togglePermission = (module: string, role: string) => {
    setPermissions(prev => ({
      ...prev,
      [module]: {
        ...prev[module as keyof typeof prev],
        [role]: !prev[module as keyof typeof prev][role as keyof typeof prev['Dashboard']],
      },
    }))
  }

  const savePermissions = () => {
    window.localStorage.setItem('transitops-permissions', JSON.stringify(permissions))
    toast({ title: 'Permissions updated', description: 'The role matrix has been saved locally.', variant: 'success' })
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">Settings & RBAC</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Adjust module access for each role and save the matrix.</p>
      </div>

      <div className="rounded-[10px] border border-border bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr>
                <th className="text-left">Module</th>
                {ROLES.map(role => <th key={role.key} className="text-center">{role.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {MODULES.map(module => (
                <tr key={module}>
                  <td className="font-medium">{module}</td>
                  {ROLES.map(role => (
                    <td key={`${module}-${role.key}`} className="text-center">
                      <Checkbox checked={permissions[module as keyof typeof permissions][role.key as keyof (typeof permissions)[keyof typeof permissions]]} onCheckedChange={() => togglePermission(module, role.key)} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border/60 p-4">
          <Button onClick={savePermissions}>Save Changes</Button>
        </div>
      </div>
    </div>
  )
}
