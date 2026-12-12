"use client"

import { useEffect } from "react"
import { useToast } from "@/hooks/use-toast"
import { initForegroundMessageListener } from "@/lib/push/push-client"

export function PushProvider() {
  const { toast } = useToast()

  useEffect(() => {
    let unsubscribe: (() => void) | null = null

    initForegroundMessageListener((payload) => {
      try {
        const p = payload as unknown
        const notification =
          typeof p === "object" && p !== null && "notification" in p
            ? (p as { notification?: unknown }).notification
            : null

        const title =
          typeof notification === "object" && notification !== null && "title" in notification
            ? (notification as { title?: unknown }).title
            : null

        const body =
          typeof notification === "object" && notification !== null && "body" in notification
            ? (notification as { body?: unknown }).body
            : null

        const finalTitle = typeof title === "string" && title ? title : "AJEMIUA"
        const finalBody = typeof body === "string" ? body : ""

        toast({
          title: finalTitle,
          description: finalBody,
        })
      } catch {
        // ignore
      }
    }).then((u) => {
      unsubscribe = u
    })

    return () => {
      if (unsubscribe) unsubscribe()
    }
  }, [toast])

  return null
}
