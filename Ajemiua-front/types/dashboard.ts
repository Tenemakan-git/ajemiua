// Types pour les éléments du dashboard
import type { UserRole } from "./index"

export interface DashboardMenuItem {
  id: string
  label: string
  href: string
  icon: string
  requiredRoles: UserRole[]
  submenu?: DashboardMenuItem[]
}

export interface DashboardStats {
  totalMembers: number
  totalEvents: number
  totalResources: number
  activeUsers: number
}
