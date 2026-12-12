"use client"

import { useEffect } from "react"

export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined") return
    if (!("serviceWorker" in navigator)) return

    let cancelled = false

    ;(async () => {
      try {
        const existing = await navigator.serviceWorker.getRegistration().catch(() => undefined)
        if (cancelled) return

        if (!existing?.active) {
          await navigator.serviceWorker.register("/sw.js")
        }

        await navigator.serviceWorker.ready.catch(() => undefined)
      } catch {
        return
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  return null
}
