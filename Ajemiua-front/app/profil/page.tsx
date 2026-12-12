"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/contexts/AuthContext"
import { DataService } from "@/lib/api/data"
import { AuthService } from "@/lib/api/auth"
import { usePermissions } from "@/hooks/use-permissions"
import { useToast } from "@/hooks/use-toast"
import { enablePushNotifications, disablePushNotifications } from "@/lib/push/push-client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import type { Evenement } from "@/types"
import type { Role, User as UserType } from "@/types"
import {
  Calendar,
  CheckCircle2,
  CreditCard,
  GraduationCap,
  Hash,
  KeyRound,
  Mail,
  Phone,
  Shield,
  User,
} from "lucide-react"

function normalizeRoleName(v: string) {
  return (v || "").trim().toLowerCase()
}

function getUserRoleNames(user: UserType | null) {
  const roles = user?.roles || []
  const names = roles
    .map((r) => {
      if (typeof r === "number") return ""
      return normalizeRoleName((r as Role).type)
    })
    .filter(Boolean)
  return Array.from(new Set(names))
}

function buildRoleMeta(type: string) {
  const clean = (type || "").trim()
  const label = clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : "Utilisateur"
  return {
    label,
    description: "Cet espace est personnalisé selon ton compte.",
  }
}

function resolvePrimaryRole(roleNames: string[]) {
  const primary = roleNames[0] || "utilisateur"
  const meta = buildRoleMeta(primary)
  return {
    key: normalizeRoleName(primary) || "utilisateur",
    label: meta.label,
    description: meta.description,
  }
}

export default function ProfilPage() {
  const { user, isAuthenticated, isLoading, logout, refreshUser } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const permissions = usePermissions()

  const [pushToken, setPushToken] = useState<string | null>(null)
  const [pushBusy, setPushBusy] = useState(false)

  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false)
  const [oldPassword, setOldPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  const [upcomingEvents, setUpcomingEvents] = useState<Evenement[]>([])
  const [isUpcomingLoading, setIsUpcomingLoading] = useState(false)
  const [upcomingError, setUpcomingError] = useState<string | null>(null)

  const [pastEvents, setPastEvents] = useState<Evenement[]>([])
  const [isPastLoading, setIsPastLoading] = useState(false)
  const [pastError, setPastError] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window === "undefined") return
    try {
      const token = window.localStorage.getItem("fcm_token")
      setPushToken(token)
    } catch {
      setPushToken(null)
    }
  }, [])

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/authentification/login")
    }
  }, [isAuthenticated, isLoading, router])

  useEffect(() => {
    if (!isLoading && user?.is_admin) {
      router.push("/dashboard")
    }
  }, [isLoading, router, user])

  useEffect(() => {
    if (isLoading) return
    if (!isAuthenticated) return
    if (!user) return
    if (user.password_changed === false) {
      router.push("/authentification/change-password")
    }
  }, [isAuthenticated, isLoading, router, user])

  useEffect(() => {
    const loadUpcoming = async () => {
      if (!user) return
      try {
        setIsUpcomingLoading(true)
        setUpcomingError(null)

        const [mine, events] = await Promise.all([
          DataService.getMyInscriptionsEvenement(),
          DataService.getEvenements(),
        ])

        const registeredIds = new Set(mine.map((i) => i.evenement))
        const now = new Date()

        const filtered = events
          .filter((e) => registeredIds.has(e.id))
          .filter((e) => {
            const dateStr = e.date_debut || e.date
            const d = dateStr ? new Date(dateStr) : null
            if (!d || Number.isNaN(d.getTime())) return false
            return d.getTime() >= now.getTime()
          })
          .sort((a, b) => {
            const da = new Date(a.date_debut || a.date)
            const db = new Date(b.date_debut || b.date)
            return da.getTime() - db.getTime()
          })

        setUpcomingEvents(filtered)
      } catch (e: any) {
        setUpcomingError(e?.message || "Erreur lors du chargement de vos événements")
        setUpcomingEvents([])
      } finally {
        setIsUpcomingLoading(false)
      }
    }

    if (!isLoading && isAuthenticated && user && !user.is_admin) {
      loadUpcoming()
    }
  }, [isAuthenticated, isLoading, user])

  useEffect(() => {
    const loadPast = async () => {
      if (!user) return
      try {
        setIsPastLoading(true)
        setPastError(null)

        const [mine, events] = await Promise.all([
          DataService.getMyInscriptionsEvenement(),
          DataService.getEvenements(),
        ])

        const registeredIds = new Set(mine.map((i) => i.evenement))
        const now = new Date()

        const filtered = events
          .filter((e) => registeredIds.has(e.id))
          .filter((e) => {
            const dateStr = e.date_debut || e.date
            const d = dateStr ? new Date(dateStr) : null
            if (!d || Number.isNaN(d.getTime())) return false
            return d.getTime() < now.getTime()
          })
          .sort((a, b) => {
            const da = new Date(a.date_debut || a.date)
            const db = new Date(b.date_debut || b.date)
            return db.getTime() - da.getTime()
          })

        setPastEvents(filtered)
      } catch (e: any) {
        setPastError(e?.message || "Erreur lors du chargement de votre historique")
        setPastEvents([])
      } finally {
        setIsPastLoading(false)
      }
    }

    if (!isLoading && isAuthenticated && user && !user.is_admin) {
      loadPast()
    }
  }, [isAuthenticated, isLoading, user])

  const upcomingCountLabel = useMemo(() => {
    const n = upcomingEvents.length
    return n === 0 ? "0" : String(n)
  }, [upcomingEvents.length])

  const handleLogout = async () => {
    await logout()
  }

  const onEnablePush = async () => {
    setPushBusy(true)
    try {
      const { token } = await enablePushNotifications()
      try {
        window.localStorage.setItem("fcm_token", token)
      } catch {
        // ignore
      }
      setPushToken(token)
      toast({
        title: "Notifications activées",
        description: "Vous recevrez désormais les notifications.",
      })
    } catch (e: any) {
      toast({
        title: "Erreur",
        description: e?.message || "Impossible d'activer les notifications",
        variant: "destructive",
      })
    } finally {
      setPushBusy(false)
    }
  }

  const onDisablePush = async () => {
    if (!pushToken) return
    setPushBusy(true)
    try {
      await disablePushNotifications(pushToken)
      try {
        window.localStorage.removeItem("fcm_token")
      } catch {
        // ignore
      }
      setPushToken(null)
      toast({
        title: "Notifications désactivées",
        description: "Vous ne recevrez plus de notifications.",
      })
    } catch {
      toast({
        title: "Erreur",
        description: "Impossible de désactiver les notifications",
        variant: "destructive",
      })
    } finally {
      setPushBusy(false)
    }
  }

  const canSubmitPasswordChange = useMemo(() => {
    if (!oldPassword.trim()) return false
    if (!newPassword.trim()) return false
    if (newPassword !== confirmPassword) return false
    return true
  }, [confirmPassword, newPassword, oldPassword])

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!canSubmitPasswordChange) return

    try {
      setIsChangingPassword(true)
      await AuthService.changePassword({ old_password: oldPassword, new_password: newPassword })
      await refreshUser()

      toast({
        title: "Mot de passe modifié",
        description: "Votre mot de passe a été changé avec succès.",
      })

      setIsChangePasswordOpen(false)
      setOldPassword("")
      setNewPassword("")
      setConfirmPassword("")
    } catch (err: any) {
      toast({
        title: "Changement échoué",
        description: err?.message || "Erreur lors du changement de mot de passe",
        variant: "destructive",
      })
    } finally {
      setIsChangingPassword(false)
    }
  }

  const getInitials = (nom?: string, prenom?: string) => {
    const n = nom?.trim() || ""
    const p = prenom?.trim() || ""
    const initials = `${p.charAt(0)}${n.charAt(0)}`.toUpperCase()
    return initials || "U"
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return "-"
    return new Date(dateString).toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  const fallbackRoleNames = useMemo(() => getUserRoleNames(user), [user])

  const effectiveRoleNames = fallbackRoleNames

  const roleInfo = useMemo(() => resolvePrimaryRole(effectiveRoleNames), [effectiveRoleNames])

  const canAccessDashboard = useMemo(() => {
    if (!user) return false
    if (user.is_admin) return true
    if (permissions.isLoading) return false
    return permissions.codes.length > 0
  }, [permissions.codes.length, permissions.isLoading, user])

  const dashboardHomeHref = useMemo(() => {
    if (!user) return "/dashboard"
    if (user.is_admin) return "/dashboard"
    if (permissions.isLoading) return "/dashboard"

    const candidates: Array<{ href: string; perms: string[] }> = [
      { href: "/dashboard/members", perms: ["members:read"] },
      { href: "/dashboard/news", perms: ["news:read"] },
      { href: "/dashboard/events", perms: ["events:read"] },
      { href: "/dashboard/galerie", perms: ["galerie:read"] },
      { href: "/dashboard/resources", perms: ["resources:read"] },
      { href: "/dashboard/reminders", perms: ["reminders:read"] },
      { href: "/dashboard/prayer-times", perms: ["prayer_times:read"] },
      { href: "/dashboard/prayer-spaces", perms: ["prayer_spaces:read"] },
      { href: "/dashboard/settings", perms: ["roles:read", "permissions:read"] },
    ]

    for (const c of candidates) {
      if (c.perms.some((p) => permissions.can(p))) return c.href
    }

    return "/dashboard"
  }, [permissions, user])

  const handleDashboard = () => {
    router.push(dashboardHomeHref)
  }

  const profileFields = useMemo(() => {
    const base = [
      {
        key: "telephone",
        label: "Téléphone",
        icon: Phone,
        value: user?.telephone,
      },
      {
        key: "email",
        label: "Email",
        icon: Mail,
        value: user?.email,
      },
      {
        key: "date_joined",
        label: "Inscrit le",
        icon: Calendar,
        value: user?.date_joined ? formatDate(user.date_joined) : "-",
      },
    ]

    const extras = [
      {
        key: "filiere",
        label: "Filière",
        icon: GraduationCap,
        value: (user as any)?.filiere,
      },
      {
        key: "genre",
        label: "Genre",
        icon: User,
        value: (user as any)?.genre,
      },
    ].filter((f) => f.value !== undefined && f.value !== null)

    return [...base, ...extras]
  }, [user])

  const roleBadges = useMemo(() => {
    return effectiveRoleNames
  }, [effectiveRoleNames])

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-ajemiua-primary"></div>
      </div>
    )
  }

  if (!isAuthenticated || !user) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-ajemiua-muted/50 to-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="flex flex-col gap-5 sm:gap-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-ajemiua-primary">Mon profil</h1>
              <p className="text-ajemiua-muted-foreground mt-1">
                Gère tes informations et accède rapidement à ton espace.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:flex sm:items-center gap-2">
              {canAccessDashboard && (
                <Button className="w-full sm:w-auto" onClick={handleDashboard}>
                  Dashboard
                </Button>
              )}
              <Button variant="outline" asChild className="w-full sm:w-auto">
                <Link href="/">Retour au site</Link>
              </Button>
              <Button variant="destructive" onClick={handleLogout} className="w-full sm:w-auto">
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
                  {user.is_member ? (
                    <Badge variant="secondary" className="gap-1">
                      <CheckCircle2 className="size-3" />
                      Membre actif
                    </Badge>
                  ) : (
                    <Badge variant="outline">En attente</Badge>
                  )}
                  {user.is_active ? <Badge>Compte actif</Badge> : <Badge variant="destructive">Compte désactivé</Badge>}
                </div>

                {roleBadges.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {roleBadges.map((r) => (
                      <Badge key={r} variant="outline" className="capitalize">
                        {r}
                      </Badge>
                    ))}
                  </div>
                )}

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
                  {profileFields
                    .filter((f) => f.value !== undefined && f.value !== null)
                    .map((f) => {
                      const Icon = f.icon
                      const value = typeof f.value === "string" ? f.value : String(f.value)
                      const displayValue = value?.trim?.() ? value : "-"

                      return (
                        <div key={f.key} className="space-y-2">
                          <div className="flex items-center gap-2 text-sm">
                            <Icon className="size-4 text-ajemiua-primary" />
                            <span className="text-muted-foreground">{f.label}</span>
                          </div>
                          <div className={`font-semibold ${f.key === "email" ? "break-all" : ""}`}>{displayValue}</div>
                        </div>
                      )
                    })}
                </div>
              </CardContent>

              <CardFooter className="flex flex-col items-stretch gap-2">
                <Button variant="outline" className="justify-start gap-2" disabled>
                  <User className="size-4" />
                  Modifier mes infos (bientôt)
                </Button>
                <Button variant="outline" className="justify-start gap-2" disabled>
                  <CreditCard className="size-4" />
                  Télécharger ma carte (bientôt)
                </Button>
                <div className="pt-2">
                  <div className="text-sm text-gray-600">Notifications</div>
                  <div className="text-sm text-gray-700 mt-1">{pushToken ? "Activées" : "Désactivées"}</div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button type="button" onClick={onEnablePush} disabled={pushBusy || !!pushToken}>
                      Activer
                    </Button>
                    <Button type="button" variant="outline" onClick={onDisablePush} disabled={pushBusy || !pushToken}>
                      Désactiver
                    </Button>
                  </div>
                </div>
                <Dialog open={isChangePasswordOpen} onOpenChange={setIsChangePasswordOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="justify-start gap-2">
                      <KeyRound className="size-4" />
                      Modifier le mot de passe
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Modifier le mot de passe</DialogTitle>
                      <DialogDescription>Définissez un nouveau mot de passe pour votre compte.</DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleChangePassword} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="profile_old_password">Ancien mot de passe</Label>
                        <Input
                          id="profile_old_password"
                          type="password"
                          value={oldPassword}
                          onChange={(e) => setOldPassword(e.target.value)}
                          required
                          disabled={isChangingPassword}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="profile_new_password">Nouveau mot de passe</Label>
                        <Input
                          id="profile_new_password"
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          required
                          disabled={isChangingPassword}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="profile_confirm_password">Confirmer</Label>
                        <Input
                          id="profile_confirm_password"
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          required
                          disabled={isChangingPassword}
                        />
                        {confirmPassword && newPassword !== confirmPassword ? (
                          <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md p-2">
                            Les mots de passe ne correspondent pas.
                          </div>
                        ) : null}
                      </div>

                      <DialogFooter>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsChangePasswordOpen(false)}
                          disabled={isChangingPassword}
                        >
                          Annuler
                        </Button>
                        <Button type="submit" disabled={isChangingPassword || !canSubmitPasswordChange}>
                          {isChangingPassword ? "Enregistrement..." : "Enregistrer"}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </CardFooter>
            </Card>

            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <GraduationCap className="size-5 text-ajemiua-primary" />
                    {`Espace ${roleInfo.label.toLowerCase()}`}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="resume">
                    <TabsList className="w-full overflow-x-auto flex-nowrap justify-start">
                      <TabsTrigger value="resume" className="shrink-0">Résumé</TabsTrigger>
                      <TabsTrigger value="evenements" className="shrink-0">
                        Événements en cours ({upcomingCountLabel})
                      </TabsTrigger>
                      <TabsTrigger value="activite" className="shrink-0">Activité</TabsTrigger>
                      <TabsTrigger value="aide" className="shrink-0">Aide</TabsTrigger>
                    </TabsList>

                    <TabsContent value="resume" className="mt-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="rounded-lg border bg-white p-4">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Shield className="size-4 text-ajemiua-primary" />
                            Statut
                          </div>
                          <div className="mt-2 text-lg font-semibold">
                            {user.is_member ? "Membre AJEMIUA" : "Validation en attente"}
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">
                            Ton statut détermine l’accès à certaines activités.
                          </p>
                        </div>
                        <div className="rounded-lg border bg-white p-4">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <User className="size-4 text-ajemiua-primary" />
                            Rôle
                          </div>
                          <div className="mt-2 text-lg font-semibold">{roleInfo.label}</div>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {roleInfo.description}
                          </p>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="activite" className="mt-4">
                      <div className="rounded-lg border bg-white p-4">
                        <div className="text-sm text-muted-foreground">Historique</div>
                        <div className="mt-1 font-semibold">Événements passés</div>

                        <div className="mt-4">
                          {isPastLoading ? (
                            <div className="flex items-center justify-center py-8">
                              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-ajemiua-primary"></div>
                            </div>
                          ) : pastError ? (
                            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-800">
                              {pastError}
                            </div>
                          ) : pastEvents.length === 0 ? (
                            <div className="text-sm text-muted-foreground">
                              Tu n’as pas encore d’événements passés dans ton historique.
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {pastEvents.map((evt) => {
                                const dt = new Date(evt.date_debut || evt.date)
                                const dateLabel = dt.toLocaleString("fr-FR", {
                                  weekday: "long",
                                  year: "numeric",
                                  month: "long",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })

                                return (
                                  <div key={evt.id} className="rounded-lg border bg-white p-4 flex flex-col gap-2">
                                    <div className="text-xs uppercase tracking-wide text-ajemiua-muted-foreground">
                                      {evt.type}
                                    </div>
                                    <div className="font-semibold text-gray-900">{evt.titre}</div>
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                      <Calendar className="h-4 w-4 text-ajemiua-primary" />
                                      <span className="capitalize">{dateLabel}</span>
                                    </div>
                                    {(evt.lieu_nom || evt.lieu_adresse) && (
                                      <div className="text-sm text-gray-600">
                                        {[evt.lieu_nom, evt.lieu_adresse].filter(Boolean).join(" • ")}
                                      </div>
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="evenements" className="mt-4">
                      <div className="rounded-lg border bg-white p-4">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-sm text-muted-foreground">À venir</div>
                            <div className="mt-1 font-semibold">Tes prochains événements</div>
                          </div>
                          <Button variant="outline" size="sm" asChild>
                            <Link href="/evenements">Voir tout</Link>
                          </Button>
                        </div>

                        <div className="mt-4">
                          {isUpcomingLoading ? (
                            <div className="flex items-center justify-center py-8">
                              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-ajemiua-primary"></div>
                            </div>
                          ) : upcomingError ? (
                            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-800">
                              {upcomingError}
                            </div>
                          ) : upcomingEvents.length === 0 ? (
                            <div className="text-sm text-muted-foreground">
                              Tu n’as aucun événement à venir pour le moment.
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {upcomingEvents.map((evt) => {
                                const dt = new Date(evt.date_debut || evt.date)
                                const dateLabel = dt.toLocaleString("fr-FR", {
                                  weekday: "long",
                                  year: "numeric",
                                  month: "long",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })

                                return (
                                  <div
                                    key={evt.id}
                                    className="rounded-lg border bg-white p-4 flex flex-col gap-2"
                                  >
                                    <div className="text-xs uppercase tracking-wide text-ajemiua-muted-foreground">
                                      {evt.type}
                                    </div>
                                    <div className="font-semibold text-gray-900">{evt.titre}</div>
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                      <Calendar className="h-4 w-4 text-ajemiua-primary" />
                                      <span className="capitalize">{dateLabel}</span>
                                    </div>
                                    {(evt.lieu_nom || evt.lieu_adresse) && (
                                      <div className="text-sm text-gray-600">
                                        {[evt.lieu_nom, evt.lieu_adresse].filter(Boolean).join(" • ")}
                                      </div>
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="aide" className="mt-4">
                      <div className="rounded-lg border bg-white p-4">
                        <div className="font-semibold">Besoin d’aide ?</div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Si tes informations sont incorrectes, contacte l’équipe AJEMIUA via la page Contact.
                        </p>
                        <div className="mt-4">
                          <Button asChild>
                            <Link href="/contact">Contacter AJEMIUA</Link>
                          </Button>
                        </div>
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Raccourcis</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Button variant="outline" className="justify-start" asChild>
                      <Link href="/evenements">Voir les événements</Link>
                    </Button>
                    <Button variant="outline" className="justify-start" asChild>
                      <Link href="/actualites">Lire les actualités</Link>
                    </Button>
                    <Button variant="outline" className="justify-start" asChild>
                      <Link href="/resources">Ressources islamiques</Link>
                    </Button>
                    <Button variant="outline" className="justify-start" asChild>
                      <Link href="/galerie">Galerie</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
