"use client"

import Image from "next/image"
import { useEffect, useState } from "react"
import { X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { AndroidInstallSheet } from "@/components/pwa/android-install-sheet"
import { estInstallee, useInstallation } from "@/hooks/use-installation"

const DISMISS_KEY = "pwa_install_banner_dismissed_at"
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000

function fermeeRecemment(): boolean {
  try {
    const date = Number(window.localStorage.getItem(DISMISS_KEY))
    return date > 0 && Date.now() - date < DISMISS_TTL_MS
  } catch {
    return false
  }
}

export function InstallPromptBanner() {
  const { plateforme, installer, invitationAttendue, aideAndroid, fermerAide } = useInstallation()
  const [fermee, setFermee] = useState(true)

  useEffect(() => setFermee(estInstallee() || fermeeRecemment()), [])

  const fermer = () => {
    setFermee(true)
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()))
    } catch {
      // stockage indisponible : la bannière reviendra à la prochaine visite
    }
  }

  const visible = !fermee && (plateforme === "android" || plateforme === "ios") && !invitationAttendue

  return (
    <>
      {visible && (
        <div className="fixed inset-x-0 bottom-3 z-[60] mx-auto w-full max-w-md px-3">
          <div className="flex items-center justify-between gap-3 rounded-2xl border bg-background p-3 shadow-lg">
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative h-9 w-9 overflow-hidden rounded-xl border bg-muted">
                <Image src="/icons/icon-192.png" alt="" fill className="object-contain" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">AJEMIUA</p>
                <p className="truncate text-xs text-muted-foreground">Installer l’application</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                className="rounded-full bg-vert hover:bg-ajemiua-accent"
                onClick={() => {
                  if (plateforme === "ios") fermer()
                  void installer()
                }}
              >
                Installer
              </Button>
              <button
                type="button"
                aria-label="Fermer"
                onClick={fermer}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border bg-background hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <AndroidInstallSheet open={aideAndroid} onClose={fermerAide} />
    </>
  )
}
