import { getApps, initializeApp } from "firebase/app"
import { getMessaging, isSupported, type Messaging } from "firebase/messaging"

let messagingSingleton: Messaging | null = null

type RuntimeFirebaseConfig = {
  apiKey?: string
  authDomain?: string
  projectId?: string
  storageBucket?: string
  messagingSenderId?: string
  appId?: string
}

function getRuntimeFirebaseConfig(): RuntimeFirebaseConfig | null {
  const g = globalThis as unknown as { __FIREBASE_CONFIG__?: RuntimeFirebaseConfig }
  return g.__FIREBASE_CONFIG__ || null
}

function getEffectiveFirebaseConfig(runtime: RuntimeFirebaseConfig | null) {
  return {
    apiKey: runtime?.apiKey || process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: runtime?.authDomain || process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: runtime?.projectId || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: runtime?.storageBucket || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: runtime?.messagingSenderId || process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: runtime?.appId || process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  }
}

function ensurePushDebugHook() {
  if (typeof window === "undefined") return

  const g = globalThis as any
  if (g.__PUSH_DEBUG__) return

  g.__PUSH_DEBUG__ = {
    getRuntimeFirebaseConfig: () => getRuntimeFirebaseConfig(),
    getEffectiveFirebaseConfig: () => getEffectiveFirebaseConfig(getRuntimeFirebaseConfig()),
    getInitializedAppOptions: () => {
      try {
        return getApps()[0]?.options || null
      } catch {
        return null
      }
    },
    isMessagingSupported: async () => {
      try {
        return await isSupported()
      } catch {
        return false
      }
    },
  }
}

export async function getFirebaseMessaging(): Promise<Messaging | null> {
  if (typeof window === "undefined") return null

  ensurePushDebugHook()

  const supported = await isSupported().catch(() => false)
  if (!supported) return null

  const runtime = getRuntimeFirebaseConfig()

  const config = getEffectiveFirebaseConfig(runtime)

  if (!config.apiKey || !config.authDomain || !config.projectId || !config.messagingSenderId || !config.appId) {
    return null
  }

  if (getApps().length === 0) {
    initializeApp(config)
  }

  if (!messagingSingleton) {
    messagingSingleton = getMessaging()
  }

  return messagingSingleton
}
