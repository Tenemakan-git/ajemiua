"use client"

import { useEffect, useRef } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"
import { ToastAction } from "@/components/ui/toast"
import { enablePushNotifications } from "@/lib/push/push-client"

export function PushPermissionPrompt() {
  const { user, isAuthenticated, isLoading } = useAuth()
  const { toast } = useToast()
  const didRun = useRef(false)

  useEffect(() => {
    if (didRun.current) return
    if (isLoading) return
    if (!isAuthenticated) return
    if (!user) return

    if (typeof window === "undefined") return
    if (typeof Notification === "undefined") return

    try {
      const alreadyPrompted = window.localStorage.getItem("push_prompt_seen")
      if (alreadyPrompted === "1") return
      const token = window.localStorage.getItem("fcm_token")
      if (token) return
    } catch {
      return
    }

    const permission = Notification.permission
    if (permission !== "default" && permission !== "granted") return

    didRun.current = true

    if (permission === "granted") {
      ;(async () => {
        try {
          const { token } = await enablePushNotifications()
          try {
            window.localStorage.setItem("fcm_token", token)
          } catch {
            // ignore
          }
          try {
            window.localStorage.setItem("push_prompt_seen", "1")
          } catch {
            // ignore
          }
        } catch (e: any) {
          toast({
            title: "Notifications",
            description: "Cliquez sur Activer pour finaliser la réception des annonces.",
            action: (
              <ToastAction
                altText="Activer"
                onClick={async () => {
                  try {
                    const { token } = await enablePushNotifications()
                    try {
                      window.localStorage.setItem("fcm_token", token)
                    } catch {
                      // ignore
                    }
                    try {
                      window.localStorage.setItem("push_prompt_seen", "1")
                    } catch {
                      // ignore
                    }
                    toast({
                      title: "Notifications activées",
                      description: "Vous recevrez désormais les notifications.",
                    })
                  } catch (err: any) {
                    toast({
                      title: "Erreur",
                      description: err?.message || "Impossible d'activer les notifications",
                      variant: "destructive",
                    })
                  }
                }}
              >
                Activer
              </ToastAction>
            ),
          })
        }
      })()
      return
    }

    let dismissPrompt: (() => void) | null = null

    const t = toast({
      title: "Notifications",
      description: "Voulez-vous recevoir les annonces ?",
      action: (
        <ToastAction
          altText="Activer"
          onClick={async () => {
            try {
              const { token } = await enablePushNotifications()
              try {
                window.localStorage.setItem("fcm_token", token)
              } catch {
                // ignore
              }
              try {
                window.localStorage.setItem("push_prompt_seen", "1")
              } catch {
                // ignore
              }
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
              if (dismissPrompt) dismissPrompt()
            }
          }}
        >
          Activer
        </ToastAction>
      ),
    })

    dismissPrompt = t.dismiss

    try {
      window.localStorage.setItem("push_prompt_seen", "1")
    } catch {
      // ignore
    }
  }, [isAuthenticated, isLoading, toast, user])

  return null
}
