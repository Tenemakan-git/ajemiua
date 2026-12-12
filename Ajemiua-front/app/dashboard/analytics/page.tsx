"use client"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { useAuth } from "@/contexts/AuthContext"
import { notFound } from "next/navigation"

export default function DashboardAnalyticsPage() {
  notFound()

  const { user } = useAuth()

  if (!user?.is_admin) {
    return (
      <DashboardLayout>
        <div className="p-4 md:p-6 lg:p-8">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 text-center">
            <p className="text-amber-800 font-semibold">Accès refusé</p>
            <p className="text-amber-700 text-sm mt-2">Vous n'avez pas les permissions pour accéder à cette page.</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="p-4 md:p-6 lg:p-8">
        <div className="mb-6 md:mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-ajemiua-primary">Statistiques</h1>
          <p className="text-ajemiua-muted-foreground text-sm md:text-base">
            Page en cours de construction.
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="text-sm text-gray-700">
            Ici, tu pourras afficher des stats (membres, actualités, rappels, ressources, événements).
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
