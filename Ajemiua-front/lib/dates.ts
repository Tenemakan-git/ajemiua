export const FUSEAU = "Africa/Abidjan"

type Entree = Date | string | null | undefined

function enDate(valeur: Entree): Date | null {
  if (!valeur) return null
  const d = valeur instanceof Date ? valeur : new Date(valeur)
  return Number.isNaN(d.getTime()) ? null : d
}

export function formater(valeur: Entree, options: Intl.DateTimeFormatOptions): string {
  const d = enDate(valeur)
  return d ? new Intl.DateTimeFormat("fr-FR", { timeZone: FUSEAU, ...options }).format(d) : ""
}

export const majuscule = (texte: string) => texte.charAt(0).toUpperCase() + texte.slice(1)

/** 12 déc. 2026 */
export const dateCourte = (v: Entree) => formater(v, { day: "numeric", month: "short", year: "numeric" })

/** Samedi 25 juillet */
export const dateLongue = (v: Entree) => majuscule(formater(v, { weekday: "long", day: "numeric", month: "long" }))

/** Décembre 2026 */
export const moisAnnee = (v: Entree) => majuscule(formater(v, { month: "long", year: "numeric" }))

/** 20:30 */
export const heure = (v: Entree) => formater(v, { hour: "2-digit", minute: "2-digit" })

/** 2026-12-17, à l'heure d'Abidjan */
export function jourISO(v: Entree): string {
  const d = enDate(v)
  return d ? new Intl.DateTimeFormat("en-CA", { timeZone: FUSEAU }).format(d) : ""
}

/** 7 Rajab 1448 */
export function dateHegirienne(date: Date): string {
  const parties = new Intl.DateTimeFormat("fr-FR-u-ca-islamic-umalqura", {
    timeZone: FUSEAU,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).formatToParts(date)
  const lire = (type: string) => parties.find((p) => p.type === type)?.value ?? ""
  return `${lire("day")} ${majuscule(lire("month"))} ${lire("year")}`
}
