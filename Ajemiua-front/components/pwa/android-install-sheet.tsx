"use client"

import { useMemo } from "react"
import { X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { detectAndroidBrowser } from "@/lib/pwa/detect-android-browser"
import { androidInstallInstructions } from "@/lib/pwa/android-install-instructions"

type Props = {
  open: boolean
  onClose: () => void
}

export function AndroidInstallSheet({ open, onClose }: Props) {
  const browser = useMemo(() => detectAndroidBrowser(), [])
  const instructions = androidInstallInstructions[browser] ?? androidInstallInstructions.chrome

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[70]">
      <button
        type="button"
        aria-label="Fermer"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />

      <div className="absolute inset-x-0 bottom-0 mx-auto w-full max-w-md px-3 pb-3">
        <div className="rounded-2xl border bg-background p-4 shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-base font-semibold">Installer l’application</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {"Android : ouvre le menu du navigateur puis ajoute AJEMIUA à l’écran d’accueil."}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border bg-background hover:bg-accent"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 space-y-2 text-sm">
            <p>
              <span className="font-semibold">Menu :</span> {instructions.menuHint}
            </p>
            <ol className="list-decimal space-y-2 pl-5">
              {instructions.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="mt-4 flex items-center justify-end gap-2">
            <Button onClick={onClose}>{"J’ai compris"}</Button>
          </div>
        </div>
      </div>
    </div>
  )
}
