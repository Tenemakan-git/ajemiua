"use client"

import Image from "next/image"
import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { AndroidInstallSheet } from "@/components/pwa/android-install-sheet"
import { detectAndroidBrowser } from "@/lib/pwa/detect-android-browser"

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>
}

const DISMISS_KEY = "pwa_install_banner_dismissed_at"
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false
  const anyNavigator = navigator as unknown as { standalone?: boolean }
  return Boolean(window.matchMedia?.("(display-mode: standalone)")?.matches) || Boolean(anyNavigator.standalone)
}

function isIOS(): boolean {
  if (typeof navigator === "undefined") return false
  const ua = navigator.userAgent.toLowerCase()
  return ua.includes("iphone") || ua.includes("ipad") || ua.includes("ipod")
}

function isAndroid(): boolean {
  if (typeof navigator === "undefined") return false
  return navigator.userAgent.toLowerCase().includes("android")
}

export function InstallPromptBanner() {
  const router = useRouter()
  const platform = useMemo(() => {
    if (isAndroid()) return "android" as const
    if (isIOS()) return "ios" as const
    return "other" as const
  }, [])

  const androidBrowser = useMemo(() => {
    if (platform !== "android") return null
    return detectAndroidBrowser()
  }, [platform])

  const isAndroidChromeOrEdge = androidBrowser === "chrome" || androidBrowser === "edge"

  const [visible, setVisible] = useState(false)
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [androidHelpOpen, setAndroidHelpOpen] = useState(false)

  useEffect(() => {
    if (platform === "other") return
    if (isStandaloneMode()) return

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }

    const onAppInstalled = () => {
      setVisible(false)
      setDeferredPrompt(null)
      setAndroidHelpOpen(false)
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt)
    window.addEventListener("appinstalled", onAppInstalled)

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt)
      window.removeEventListener("appinstalled", onAppInstalled)
    }
  }, [platform])

  useEffect(() => {
    if (platform === "other") return
    if (isStandaloneMode()) return

    try {
      const raw = window.localStorage.getItem(DISMISS_KEY)
      const lastDismiss = raw ? Number(raw) : 0
      if (Number.isFinite(lastDismiss) && lastDismiss > 0 && Date.now() - lastDismiss < DISMISS_TTL_MS) {
        return
      }
    } catch {
      // ignore
    }

    if (platform === "android" && isAndroidChromeOrEdge && !deferredPrompt) {
      setVisible(false)
      return
    }

    setVisible(true)
  }, [platform, deferredPrompt, isAndroidChromeOrEdge])

  const onClose = () => {
    setVisible(false)
    setAndroidHelpOpen(false)
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()))
    } catch {
      // ignore
    }
  }

  const onInstallClick = async () => {
    if (platform === "ios") {
      onClose()
      router.push("/tutoriel/ios")
      return
    }

    if (platform === "android") {
      if (deferredPrompt) {
        await deferredPrompt.prompt()
        try {
          await deferredPrompt.userChoice
        } finally {
          setDeferredPrompt(null)
        }
        return
      }

      if (!isAndroidChromeOrEdge) {
        setAndroidHelpOpen(true)
      }
    }
  }

  if (!visible) return null

  return (
    <>
      <div className="fixed inset-x-0 bottom-3 z-[60] mx-auto w-full max-w-md px-3">
        <div className="flex items-center justify-between gap-3 rounded-2xl border bg-background p-3 shadow-lg">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative h-9 w-9 overflow-hidden rounded-xl border bg-muted">
              <Image src="/icons/icon-192.png" alt="AJEMIUA" fill className="object-contain" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">AJEMIUA</p>
              <p className="truncate text-xs text-muted-foreground">Installer l’application</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button size="sm" className="rounded-full" onClick={onInstallClick}>
              Télécharger
            </Button>
            <button
              type="button"
              aria-label="Fermer"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border bg-background hover:bg-accent"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <AndroidInstallSheet open={androidHelpOpen} onClose={() => setAndroidHelpOpen(false)} />
    </>
  )
}
