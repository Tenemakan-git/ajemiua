import { getApiUrl, API_ENDPOINTS, getPushPublicKey } from "@/configs/config"
import { getFirebaseMessaging } from "@/lib/push/firebase"
import { getToken, onMessage } from "firebase/messaging"

export type EnablePushResult = {
  token: string
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

function waitForServiceWorkerActivation(reg: ServiceWorkerRegistration, timeoutMs: number): Promise<ServiceWorkerRegistration> {
  if (reg.active) return Promise.resolve(reg)

  const candidate = reg.installing || reg.waiting
  if (!candidate) {
    return Promise.reject(new Error("Service Worker non prêt. Recharge la page puis réessaie."))
  }

  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      cleanup()
      reject(new Error("Service Worker non prêt. Recharge la page puis réessaie."))
    }, timeoutMs)

    const cleanup = () => {
      clearTimeout(timeoutId)
      candidate.removeEventListener("statechange", onStateChange)
    }

    const onStateChange = () => {
      if (reg.active || candidate.state === "activated") {
        cleanup()
        resolve(reg)
      }
    }

    candidate.addEventListener("statechange", onStateChange)
    onStateChange()
  })
}

async function waitForServiceWorkerReady(timeoutMs = 10000): Promise<ServiceWorkerRegistration> {
  if (!("serviceWorker" in navigator)) {
    throw new Error("Service Worker non supporté sur ce navigateur")
  }

  const existing = await navigator.serviceWorker.getRegistration().catch(() => undefined)
  if (existing?.active) {
    return existing
  }

  let reg: ServiceWorkerRegistration
  try {
    reg = await navigator.serviceWorker.register("/sw.js")
  } catch (e: any) {
    throw new Error(e?.message || "Échec d'enregistrement du Service Worker")
  }

  if (reg?.active) {
    return reg
  }

  const ready = navigator.serviceWorker.ready

  const timeout = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error("Service Worker non prêt. Recharge la page puis réessaie.")), timeoutMs)
  })

  const registration = (await Promise.race([ready, timeout])) as ServiceWorkerRegistration
  const candidate = registration || reg
  if (candidate?.active) {
    return candidate
  }

  const activated = await waitForServiceWorkerActivation(candidate, timeoutMs)
  if (!activated?.active) {
    throw new Error("Service Worker non actif. Recharge la page puis réessaie.")
  }
  return activated
}

function getVapidKey(): string | null {
  const g = globalThis as unknown as { __FIREBASE_VAPID_KEY__?: string }
  return g.__FIREBASE_VAPID_KEY__ || process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || null
}

export async function enablePushNotifications(): Promise<EnablePushResult> {
  if (typeof window === "undefined") {
    throw new Error("Not available")
  }

  if ("Notification" in window && Notification.permission === "denied") {
    throw new Error("Permission refusée (déjà bloquée dans les réglages du navigateur)")
  }

  // Laisser le temps au Service Worker de s'enregistrer/activer avant d'afficher la demande de permission.
  // Note: certains navigateurs peuvent exiger un geste utilisateur "immédiat" pour afficher la boîte de dialogue.
  await waitForServiceWorkerReady().catch(() => undefined)
  await sleep(6000)

  const permission = await Notification.requestPermission()
  if (permission !== "granted") {
    throw new Error("Permission refusée")
  }

  const messaging = await getFirebaseMessaging()
  if (!messaging) {
    throw new Error("Firebase Messaging non supporté ou non configuré")
  }

  const vapidKey = getVapidKey()
  if (!vapidKey) {
    throw new Error("NEXT_PUBLIC_FIREBASE_VAPID_KEY manquante")
  }

  const registration = await waitForServiceWorkerReady()

  const token = await getToken(messaging, {
    vapidKey,
    serviceWorkerRegistration: registration,
  })

  if (!token) {
    throw new Error("Impossible de récupérer le token FCM")
  }

  const pushKey = getPushPublicKey()

  const registerResp = await fetch(getApiUrl(API_ENDPOINTS.PUSH_REGISTER_TOKEN), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(pushKey ? { "X-Push-Key": pushKey } : {}),
    },
    body: JSON.stringify({ token }),
  })

  if (!registerResp.ok) {
    const err = await registerResp.json().catch(() => ({ detail: "Erreur" }))
    throw new Error(err.detail || err.message || "Erreur lors de l'enregistrement du token")
  }

  return { token }
}

export async function disablePushNotifications(token: string): Promise<void> {
  const pushKey = getPushPublicKey()
  await fetch(getApiUrl(API_ENDPOINTS.PUSH_UNREGISTER_TOKEN), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(pushKey ? { "X-Push-Key": pushKey } : {}),
    },
    body: JSON.stringify({ token }),
  })
}

export async function initForegroundMessageListener(onData: (payload: unknown) => void): Promise<() => void> {
  const messaging = await getFirebaseMessaging()
  if (!messaging) return () => {}

  const unsubscribe = onMessage(messaging, (payload) => {
    onData(payload)
  })

  return unsubscribe
}
