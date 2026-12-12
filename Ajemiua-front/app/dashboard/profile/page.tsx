"use client"

import { useMemo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { useAuth } from "@/contexts/AuthContext"
import { usePermissions } from "@/hooks/use-permissions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Calendar, Hash, Mail, Phone, RefreshCw, Shield, User } from "lucide-react"
import type { Role } from "@/types"

const ALLOWED_RBAC_ROLES = new Set(["admin", "bureau", "moderateur"])

function normalizeRoleName(v: string) {
  return (v || "").trim().toLowerCase()
}

export default function AdminProfilePage() {
  const { user, isLoading, logout } = useAuth()
  const router = useRouter()
  const permissions = usePermissions()

  const canAccess = useMemo(() => {
    if (!user) return false
    if (user.is_admin) return true

    const roles = user.roles || []
    const normalized = roles
      .map((r) => {
        if (typeof r === "number") return ""
        return normalizeRoleName(r.type)
      })
      .filter(Boolean)

    return normalized.some((r) => ALLOWED_RBAC_ROLES.has(r))
  }, [user])

  const rolesLabel = useMemo(() => {
    const roles = user?.roles || []
    const names = roles
      .map((r) => {
        if (typeof r === "number") return ""
        return (r as Role).type
      })
      .filter(Boolean)

    return names.length ? names.join(", ") : "—"
  }, [user?.roles])

  const roleBadges = useMemo(() => {
    const roles = user?.roles || []
    const names = roles
      .map((r) => {
        if (typeof r === "number") return ""
        return (r as Role).type
      })
      .filter(Boolean)
    return Array.from(new Set(names))
  }, [user?.roles])

  const permissionSummary = useMemo(() => {
    const moduleLabels: Record<string, string> = {
      members: "Membres",
      roles: "Rôles",
      permissions: "Permissions",
      news: "Actualités",
      events: "Événements",
      galerie: "Galerie",
      resources: "Bibliothèque",
      reminders: "Rappels",
      archives: "Archives",
      prayer_times: "Horaires de prière",
      prayer_spaces: "Espaces de prière",
    }
    const actionOrder = ["read", "create", "update", "delete"] as const

    const set = new Set(permissions.codes)

    return Object.keys(moduleLabels)
      .map((module) => {
        const actions = {
          read: set.has(`${module}:read`),
          create: set.has(`${module}:create`),
          update: set.has(`${module}:update`),
          delete: set.has(`${module}:delete`),
        }
        const count = actionOrder.reduce((acc, a) => acc + (actions[a] ? 1 : 0), 0)
        return {
          module,
          label: moduleLabels[module] || module,
          actions,
          count,
        }
      })
      .filter((row) => row.count > 0)
  }, [permissions.codes])

  const getInitials = (nom?: string, prenom?: string) => {
    const n = nom?.trim() || ""
    const p = prenom?.trim() || ""
    const initials = `${p.charAt(0)}${n.charAt(0)}`.toUpperCase()
    return initials || "U"
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return "—"
    return new Date(dateString).toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  const handleLogout = async () => {
    await logout()
  }

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="p-4 md:p-6 lg:p-8">
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-ajemiua-primary" />
          </div>
        </div>
      </DashboardLayout>
    )
  }

  if (!user || !canAccess) {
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
        <div className="mb-6 md:mb-8 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-ajemiua-primary">Profil administrateur</h1>
            <p className="text-ajemiua-muted-foreground text-sm md:text-base">Consulte tes informations et ton statut.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <Link href="/">Retour au site</Link>
            </Button>
            <Button variant="destructive" onClick={handleLogout}>
              Déconnexion
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1">
            <CardHeader className="space-y-3">
              <div className="flex items-center gap-4">
                <Avatar className="size-12">
                  <AvatarFallback className="bg-ajemiua-primary text-white font-bold">
                    {getInitials(user.nom, user.prenom)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <CardTitle className="truncate">
                    {user.prenom} {user.nom}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground truncate">{user.matricule}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Badge className="gap-1">
                  <Shield className="size-3" />
                  Administrateur
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <Hash className="size-4 text-ajemiua-primary" />
                  <span className="text-muted-foreground">Matricule</span>
                </div>
                <div className="font-semibold">{user.matricule}</div>
              </div>

              <Separator />

              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="size-4 text-ajemiua-primary" />
                    <span className="text-muted-foreground">Téléphone</span>
                  </div>
                  <div className="font-semibold">{user.telephone || "—"}</div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="size-4 text-ajemiua-primary" />
                    <span className="text-muted-foreground">Email</span>
                  </div>
                  <div className="font-semibold break-all">{user.email || "—"}</div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="size-4 text-ajemiua-primary" />
                    <span className="text-muted-foreground">Inscrit le</span>
                  </div>
                  <div className="font-semibold">{formatDate(user.date_joined)}</div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <User className="size-4 text-ajemiua-primary" />
                    <span className="text-muted-foreground">Rôles</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {roleBadges.length ? (
                      roleBadges.map((r) => (
                        <Badge key={r} variant="secondary">
                          {r}
                        </Badge>
                      ))
                    ) : (
                      <div className="font-semibold">{rolesLabel}</div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>

            <CardFooter className="flex flex-col items-stretch gap-2">
              <Button
                variant="outline"
                className="justify-start gap-2"
                onClick={() => router.push("/dashboard/permissions")}
              >
                <Shield className="size-4" />
                Gérer les permissions
              </Button>
            </CardFooter>
          </Card>

          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2">
                    <Shield className="size-5 text-ajemiua-primary" />
                    Mes permissions
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => permissions.refresh()}
                    disabled={permissions.isLoading}
                    className="gap-2"
                  >
                    <RefreshCw className={`size-4 ${permissions.isLoading ? "animate-spin" : ""}`} />
                    Actualiser
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {permissions.error ? (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <p className="text-amber-800 text-sm">{permissions.error}</p>
                  </div>
                ) : permissions.isLoading ? (
                  <div className="text-sm text-muted-foreground">Chargement des permissions…</div>
                ) : permissionSummary.length === 0 ? (
                  <div className="text-sm text-muted-foreground">Aucune permission trouvée.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px]">
                      <thead>
                        <tr className="text-left text-xs text-muted-foreground">
                          <th className="py-2 pr-4">Module</th>
                          <th className="py-2 pr-4">Lire</th>
                          <th className="py-2 pr-4">Créer</th>
                          <th className="py-2 pr-4">Modifier</th>
                          <th className="py-2 pr-4">Supprimer</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {permissionSummary.map((row) => (
                          <tr key={row.module} className="text-sm">
                            <td className="py-3 pr-4 font-medium text-ajemiua-primary">{row.label}</td>
                            <td className="py-3 pr-4">
                              {row.actions.read ? <Badge>OK</Badge> : <span className="text-muted-foreground">—</span>}
                            </td>
                            <td className="py-3 pr-4">
                              {row.actions.create ? <Badge>OK</Badge> : <span className="text-muted-foreground">—</span>}
                            </td>
                            <td className="py-3 pr-4">
                              {row.actions.update ? <Badge>OK</Badge> : <span className="text-muted-foreground">—</span>}
                            </td>
                            <td className="py-3 pr-4">
                              {row.actions.delete ? <Badge>OK</Badge> : <span className="text-muted-foreground">—</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
              <CardFooter className="justify-end gap-2">
                <Button variant="outline" onClick={() => router.push("/dashboard/roles")}>Rôles</Button>
                <Button onClick={() => router.push("/dashboard/permissions")}>Gérer</Button>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Raccourcis</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Button variant="outline" className="justify-start" asChild>
                    <Link href="/dashboard/members">Membres</Link>
                  </Button>
                  <Button variant="outline" className="justify-start" asChild>
                    <Link href="/dashboard/news">Actualités</Link>
                  </Button>
                  <Button variant="outline" className="justify-start" asChild>
                    <Link href="/dashboard/events">Événements</Link>
                  </Button>
                  <Button variant="outline" className="justify-start" asChild>
                    <Link href="/dashboard/roles">Rôles</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
