import { formater, jourISO } from "@/lib/dates"

export const PRIERES = [
  { cle: "fajr", nom: "Fajr", arabe: "الفجر" },
  { cle: "dhuhr", nom: "Dhuhr", arabe: "الظهر" },
  { cle: "asr", nom: "Asr", arabe: "العصر" },
  { cle: "maghrib", nom: "Maghrib", arabe: "المغرب" },
  { cle: "isha", nom: "Isha", arabe: "العشاء" },
] as const

export type ClePriere = (typeof PRIERES)[number]["cle"]
export type Horaires = Record<ClePriere, string> & {
  ville: string
  /** Heures d'iqama renseignées par le bureau */
  iqama?: Partial<Record<ClePriere, string>>
  /** Prière du vendredi */
  jumua?: string
}

export interface ProchainePriere {
  index: number
  minutes: number
  demain: boolean
}

export function enMinutes(hhmm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm)
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

/** Minutes écoulées depuis minuit, à l'heure d'Abidjan */
export function minutesDuJour(date: Date): number {
  return enMinutes(formater(date, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })) ?? 0
}

export function prochainePriere(horaires: Horaires, maintenant: Date): ProchainePriere | null {
  const temps = PRIERES.map((p) => enMinutes(horaires[p.cle]))
  if (temps.some((t) => t === null)) return null
  const now = minutesDuJour(maintenant)
  const index = temps.findIndex((t) => (t as number) > now)
  if (index >= 0) return { index, minutes: (temps[index] as number) - now, demain: false }
  return { index: 0, minutes: (temps[0] as number) + 24 * 60 - now, demain: true }
}

/** 72 → « 1 h 12 min » */
export function dureeLisible(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${String(m).padStart(2, "0")} min` : `${h} h`
}

const ABIDJAN = { lat: 5.36, lng: -4.008 }
const rad = (deg: number) => (deg * Math.PI) / 180

/** Lever du soleil à Abidjan (équations solaires de la NOAA, précision d'environ une minute) */
export function leverDuSoleil(date: Date): string {
  const [annee, mois, jour] = jourISO(date).split("-").map(Number)
  const rang = (Date.UTC(annee, mois - 1, jour) - Date.UTC(annee, 0, 1)) / 86_400_000
  const g = ((2 * Math.PI) / 365) * (rang - 0.25)
  const equation =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(g) -
      0.032077 * Math.sin(g) -
      0.014615 * Math.cos(2 * g) -
      0.040849 * Math.sin(2 * g))
  const declinaison =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g)
  const angle = Math.acos(
    Math.cos(rad(90.833)) / (Math.cos(rad(ABIDJAN.lat)) * Math.cos(declinaison)) -
      Math.tan(rad(ABIDJAN.lat)) * Math.tan(declinaison),
  )
  // Abidjan est à UTC+0 toute l'année
  const total = Math.round(720 - 4 * (ABIDJAN.lng + (angle * 180) / Math.PI) - equation)
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`
}
