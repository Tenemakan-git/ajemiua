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
}
