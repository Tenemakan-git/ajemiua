"use client"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Calendar, BookOpen, BarChart3, User, Phone, Hash, Shield, CheckCircle2 } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { useEffect, useMemo, useState } from "react"
import { DataService, type DashboardStats } from "@/lib/api/data"

export default function DashboardPage() {
  const { user } = useAuth()

  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null)
  const [statsError, setStatsError] = useState<string | null>(null)
  const [statsLoading, setStatsLoading] = useState<boolean>(true)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setStatsLoading(true)
      setStatsError(null)
      try {
        const data = await DataService.getDashboardStats()
        if (!cancelled) setDashboardStats(data)
      } catch (e) {
        const message = e instanceof Error ? e.message : "Erreur lors de la récupération des statistiques"
        if (!cancelled) setStatsError(message)
      } finally {
        if (!cancelled) setStatsLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  const stats = useMemo(() => {
    const members = dashboardStats?.members_active
    const events = dashboardStats?.events
    const resources = dashboardStats?.resources
    const engagement = dashboardStats?.engagement_pct

    return [
      {
        label: "Membres Actifs",
        value: statsLoading ? "…" : statsError ? "-" : String(members ?? 0),
        icon: Users,
        color: "bg-ajemiua-primary",
      },
      {
        label: "Événements",
        value: statsLoading ? "…" : statsError ? "-" : String(events ?? 0),
        icon: Calendar,
        color: "bg-ajemiua-secondary",
      },
      {
        label: "Ressources",
        value: statsLoading ? "…" : statsError ? "-" : String(resources ?? 0),
        icon: BookOpen,
        color: "bg-ajemiua-accent",
      },
      {
        label: "Engagement",
        value: statsLoading ? "…" : statsError ? "-" : `${engagement ?? 0}%`,
        icon: BarChart3,
        color: "bg-blue-500",
      },
    ]
  }, [dashboardStats, statsError, statsLoading])

  const getInitials = (nom: string, prenom: string) => {
    return `${nom.charAt(0)}${prenom.charAt(0)}`.toUpperCase()
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  return (
    <DashboardLayout>
      <div className="p-4 md:p-6 lg:p-8">
        <div className="mb-6 md:mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-ajemiua-primary">Tableau de bord</h1>
          <p className="text-ajemiua-muted-foreground text-sm md:text-base">Bienvenue sur le dashboard AJEMIUA</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {stats.map((stat) => {
            const Icon = stat.icon
            return (
              <div key={stat.label} className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-ajemiua-muted-foreground">{stat.label}</p>
                    <p className="text-2xl font-bold text-ajemiua-primary mt-1">{stat.value}</p>
                  </div>
                  <div className={`${stat.color} p-3 rounded-lg`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Association Card Member - Carte style bancaire */}
        {user && (
          <div className="mt-6 md:mt-8">
            <div className="relative overflow-hidden rounded-2xl shadow-2xl">
              {/* Carte principale avec dégradé */}
              <div className="relative bg-ajemiua-accent p-6 md:p-8 text-white">
                
                {/* Contenu de la carte */}
                <div className="relative z-10">
                  {/* En-tête de la carte */}
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h3 className="text-sm md:text-base font-medium opacity-90 mb-1">AJEMIUA</h3>
                      <p className="text-xs md:text-sm opacity-75">Carte de Membre</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {user.is_member ? (
                        <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm">
                          <CheckCircle2 className="w-4 h-4" />
                          <span className="text-xs md:text-sm font-semibold">Actif</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-yellow-500/30 backdrop-blur-sm">
                          <span className="text-xs md:text-sm font-semibold">En attente</span>
                        </div>
                      )}
                      {user.is_admin && (
                        <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-blue-500/30 backdrop-blur-sm">
                          <Shield className="w-4 h-4" />
                          <span className="text-xs md:text-sm font-semibold">Admin</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Informations principales */}
                  <div className="mb-6">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 md:w-16 md:h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white text-xl md:text-2xl font-bold border-2 border-white/30">
                        {getInitials(user.nom, user.prenom)}
                      </div>
                      <div>
                        <h2 className="text-xl md:text-2xl lg:text-3xl font-bold mb-1">
                          {user.prenom} {user.nom}
                        </h2>
                        <p className="text-sm md:text-base opacity-90">Membre de l'association</p>
                      </div>
                    </div>
                  </div>

                  {/* Informations secondaires */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 pt-6 border-t border-white/20">
                    <div>
                      <p className="text-xs md:text-sm opacity-75 mb-1">Matricule</p>
                      <p className="text-base md:text-lg font-semibold tracking-wider">
                        {user.matricule}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs md:text-sm opacity-75 mb-1">Téléphone</p>
                      <p className="text-base md:text-lg font-semibold">
                        {user.telephone}
                      </p>
                    </div>
                    {user.email && (
                      <div>
                        <p className="text-xs md:text-sm opacity-75 mb-1">Email</p>
                        <p className="text-base md:text-lg font-semibold truncate">
                          {user.email}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-xs md:text-sm opacity-75 mb-1">Membre depuis</p>
                      <p className="text-base md:text-lg font-semibold">
                        {new Date(user.date_joined).getFullYear()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        
      </div>
    </DashboardLayout>
  )
}
