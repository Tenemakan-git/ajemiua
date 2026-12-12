import type { AndroidBrowser } from "@/lib/pwa/detect-android-browser"

export type AndroidInstallInstructions = {
  menuHint: string
  steps: readonly string[]
}

export const androidInstallInstructions: Record<AndroidBrowser, AndroidInstallInstructions> = {
  firefox: {
    menuHint: "⋮",
    steps: [
      "Appuie sur le menu ⋮ du navigateur.",
      "Choisis ‘Installer’ ou ‘Ajouter à l’écran d’accueil’.",
      "Confirme en appuyant sur ‘Ajouter’.",
    ],
  },
  edge: {
    menuHint: "…",
    steps: [
      "Ouvre le menu … du navigateur.",
      "Choisis ‘Installer l’application’ (ou ‘Ajouter à l’écran d’accueil’).",
      "Confirme l’installation.",
    ],
  },
  opera: {
    menuHint: "Menu",
    steps: [
      "Ouvre le menu du navigateur.",
      "Choisis ‘Ajouter à l’écran d’accueil’ (ou ‘Installer l’application’).",
      "Confirme en appuyant sur ‘Ajouter’.",
    ],
  },
  samsung: {
    menuHint: "⋮",
    steps: [
      "Appuie sur le menu ⋮.",
      "Choisis ‘Ajouter page à’ puis ‘Écran d’accueil’.",
      "Confirme en appuyant sur ‘Ajouter’.",
    ],
  },
  chrome: {
    menuHint: "⋮",
    steps: [
      "Appuie sur le menu ⋮.",
      "Choisis ‘Installer l’application’ ou ‘Ajouter à l’écran d’accueil’.",
      "Confirme en appuyant sur ‘Ajouter’.",
    ],
  },
  unknown: {
    menuHint: "Menu",
    steps: [
      "Ouvre le menu du navigateur.",
      "Cherche ‘Installer l’application’ ou ‘Ajouter à l’écran d’accueil’.",
      "Confirme l’ajout.",
    ],
  },
} as const
