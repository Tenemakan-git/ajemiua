"use client"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { useAuth } from "@/contexts/AuthContext"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
import { useToast } from "@/hooks/use-toast"
import { enablePushNotifications, disablePushNotifications } from "@/lib/push/push-client"

export default function DashboardSettingsPage() {
  const { user, logout } = useAuth()
  const { toast } = useToast()
  const [pushToken, setPushToken] = useState<string | null>(null)
  const [pushBusy, setPushBusy] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return
    try {
      const token = window.localStorage.getItem("fcm_token")
      setPushToken(token)
    } catch {
      setPushToken(null)
    }
  }, [])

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

  return (
    <DashboardLayout>
      <div className="p-4 md:p-6 lg:p-8">
        <div className="mb-6 md:mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-ajemiua-primary">Paramètres</h1>
          <p className="text-ajemiua-muted-foreground text-sm md:text-base">
            Gérez les informations de votre compte.
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-5 space-y-3">
          <div className="text-sm text-gray-600">Matricule</div>
          <div className="text-base font-semibold text-gray-900">{user?.matricule ?? "-"}</div>

          <div className="text-sm text-gray-600 pt-2">Nom</div>
          <div className="text-base font-semibold text-gray-900">
            {user ? `${user.prenom} ${user.nom}` : "-"}
          </div>

          <div className="pt-6 border-t space-y-2">
            <div className="text-sm text-gray-600">Notifications</div>
            <div className="text-sm text-gray-700">
              {pushToken ? "Activées" : "Désactivées"}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button type="button" onClick={onEnablePush} disabled={pushBusy || !!pushToken}>
                Activer
              </Button>
              <Button type="button" variant="outline" onClick={onDisablePush} disabled={pushBusy || !pushToken}>
                Désactiver
              </Button>
            </div>
          </div>

          <div className="pt-4">
            <Button
              type="button"
              variant="destructive"
              onClick={() => logout()}
            >
              Déconnexion
            </Button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
