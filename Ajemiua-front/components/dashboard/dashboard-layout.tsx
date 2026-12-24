import type { ReactNode } from "react"

/**
 * Ancienne coque du tableau de bord. La garde d'accès et le menu sont désormais dans
 * app/dashboard/layout.tsx (CoqueBureau) : ce composant ne fait plus que rendre son contenu.
 */
export function DashboardLayout({ children }: { children: ReactNode }) {
  return <>{children}</>
}
