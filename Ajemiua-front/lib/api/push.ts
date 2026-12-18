/** Enregistrement des appareils pour les notifications push (Firebase Cloud Messaging) */
import { getPushPublicKey } from "@/configs/config"
import { http } from "./client"

const entetes = (): Record<string, string> => {
  const cle = getPushPublicKey()
  return cle ? { "X-Push-Key": cle } : {}
}

export const push = {
  enregistrerAppareil: (token: string) =>
    http.post("/push/register-token/", { token }, { entetes: entetes(), messageParDefaut: "Impossible d'activer les notifications." }),
  retirerAppareil: (token: string) => http.post("/push/unregister-token/", { token }, { entetes: entetes() }),
  /** Envoie une notification d'essai à tous les appareils inscrits (push:send) */
  tester: (message?: { title?: string; body?: string; url?: string }) =>
    http.post<{ success_count?: number; failure_count?: number }>("/push/test/", message ?? {}, {
      auth: "oui",
      messageParDefaut: "L'envoi de la notification d'essai a échoué.",
    }),
}
