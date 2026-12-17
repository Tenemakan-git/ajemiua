import { useEffect, useState } from "react"
import { DataService } from "@/lib/api/data"
import { EXEMPLES_ACTIFS, HORAIRES_EXEMPLE } from "@/lib/exemples"
import type { Horaires } from "@/lib/prayer/horaires"

const VIDE: Horaires = {
  fajr: "--:--",
  dhuhr: "--:--",
  asr: "--:--",
  maghrib: "--:--",
  isha: "--:--",
  ville: "Abidjan",
}

let requete: Promise<Horaires> | null = null

async function charger(): Promise<Horaires> {
  try {
    const d = await DataService.getPrayerTimesCurrent()
    const lire = (v: unknown) => (typeof v === "string" && v ? v.slice(0, 5) : "--:--")
    const horaires: Horaires = {
      fajr: lire(d?.fajr),
      dhuhr: lire(d?.dhuhr),
      asr: lire(d?.asr),
      maghrib: lire(d?.maghrib),
      isha: lire(d?.isha),
      ville: d?.city ? String(d.city) : "Abidjan",
    }
    if (horaires.fajr !== "--:--") return horaires
  } catch {
    requete = null // on réessaiera à la prochaine page
  }
  return EXEMPLES_ACTIFS ? HORAIRES_EXEMPLE : VIDE
}

/** Horaires de prière du jour, partagés entre l'accueil, le pied de page et les espaces de prière. */
export function useHoraires(): Horaires {
  const [horaires, setHoraires] = useState<Horaires>(VIDE)

  useEffect(() => {
    let annule = false
    requete ??= charger()
    requete.then((h) => {
      if (!annule) setHoraires(h)
    })
    return () => {
      annule = true
    }
  }, [])

  return horaires
}
