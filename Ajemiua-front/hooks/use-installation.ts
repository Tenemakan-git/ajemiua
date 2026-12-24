import { useEffect, useState, useSyncExternalStore } from "react"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import { detectAndroidBrowser } from "@/lib/pwa/detect-android-browser"

type EvenementInstallation = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>
}

// Le navigateur n'envoie l'invitation qu'une fois : elle est partagée par tous les boutons d'installation.
let invitation: EvenementInstallation | null = null
const abonnes = new Set<() => void>()

function definirInvitation(valeur: EvenementInstallation | null) {
  invitation = valeur
  abonnes.forEach((prevenir) => prevenir())
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault()
    definirInvitation(e as EvenementInstallation)
  })
  window.addEventListener("appinstalled", () => definirInvitation(null))
}

function abonner(prevenir: () => void) {
  abonnes.add(prevenir)
  return () => {
    abonnes.delete(prevenir)
  }
}

export function estInstallee(): boolean {
  const ios = (navigator as unknown as { standalone?: boolean }).standalone
  return window.matchMedia?.("(display-mode: standalone)").matches || Boolean(ios)
}

export type Plateforme = "android" | "ios" | "autre"

function lirePlateforme(): Plateforme {
  const ua = navigator.userAgent.toLowerCase()
  if (ua.includes("android")) return "android"
  return /iphone|ipad|ipod/.test(ua) ? "ios" : "autre"
}

/** Installation de l'application (PWA), selon l'appareil du visiteur */
export function useInstallation() {
  const router = useRouter()
  const { toast } = useToast()
  const prete = useSyncExternalStore(abonner, () => invitation !== null, () => false)
  const [plateforme, setPlateforme] = useState<Plateforme | null>(null)
  const [aideAndroid, setAideAndroid] = useState(false)

  useEffect(() => setPlateforme(lirePlateforme()), [])

  const installer = async () => {
    if (estInstallee()) {
      toast({ title: "L’application est déjà installée." })
      return
    }
    if (invitation) {
      const demande = invitation
      definirInvitation(null)
      await demande.prompt()
      return
    }
    if (plateforme === "ios") {
      router.push("/tutoriel/ios")
      return
    }
    if (plateforme === "android") {
      setAideAndroid(true)
      return
    }
    toast({
      title: "Installer l’application",
      description: "Ouvrez le menu de votre navigateur (Chrome ou Edge) et choisissez « Installer AJEMIUA ».",
    })
  }

  /** Chrome et Edge sur Android savent proposer l'installation eux-mêmes */
  const invitationAttendue =
    plateforme === "android" && ["chrome", "edge"].includes(detectAndroidBrowser() ?? "") && !prete

  return { plateforme, installer, invitationAttendue, aideAndroid, fermerAide: () => setAideAndroid(false) }
}
