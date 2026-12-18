"use client"

import { useEffect, useState } from "react"
import { disablePushNotifications, enablePushNotifications } from "@/lib/push/push-client"
import { Interrupteur } from "../ui"

const CLE_JETON = "fcm_token"

/**
 * Notifications push sur cet appareil (Firebase) : même comportement que l'ancienne page profil,
 * le jeton est gardé dans le navigateur sous « fcm_token ».
 */
export function NotificationsPush() {
  const [jeton, setJeton] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)
  const [message, setMessage] = useState<{ ton: "ok" | "erreur"; texte: string } | null>(null)

  useEffect(() => {
    try {
      setJeton(window.localStorage.getItem(CLE_JETON))
    } catch {
      setJeton(null)
    }
  }, [])

  const basculer = async (activer: boolean) => {
    setOccupe(true)
    setMessage(null)
    try {
      if (activer) {
        const { token } = await enablePushNotifications()
        try {
          window.localStorage.setItem(CLE_JETON, token)
        } catch {
          // stockage indisponible : le jeton reste valable pour cette session
        }
        setJeton(token)
        setMessage({ ton: "ok", texte: "Notifications activées sur cet appareil." })
      } else if (jeton) {
        await disablePushNotifications(jeton)
        try {
          window.localStorage.removeItem(CLE_JETON)
        } catch {
          // ignore
        }
        setJeton(null)
        setMessage({ ton: "ok", texte: "Notifications désactivées sur cet appareil." })
      }
    } catch (e) {
      setMessage({
        ton: "erreur",
        texte:
          e instanceof Error && e.message
            ? `Impossible de ${activer ? "activer" : "désactiver"} les notifications : ${e.message}`
            : `Impossible de ${activer ? "activer" : "désactiver"} les notifications.`,
      })
    } finally {
      setOccupe(false)
    }
  }

  return (
    <div className="border-t border-[#EEF2EF] py-4">
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-encre">
            Notifications sur cet appareil
          </div>
          <p className="mt-1 text-[13px] leading-normal text-gris">
            Une alerte à chaque nouvel événement, actualité, ressource ou rappel publié par l&apos;association.
          </p>
        </div>
        <Interrupteur
          actif={Boolean(jeton)}
          onChange={basculer}
          label="Notifications sur cet appareil"
          disabled={occupe}
        />
      </div>
      <p role="status" className="mt-2 min-h-5 text-[13px] font-medium">
        {occupe ? (
          <span className="text-gris">{jeton ? "Désactivation…" : "Activation… accepte la demande de ton navigateur."}</span>
        ) : (
          message && <span className={message.ton === "ok" ? "text-[#0B5E3B]" : "text-[#9A2D1F]"}>{message.texte}</span>
        )}
      </p>
    </div>
  )
}
