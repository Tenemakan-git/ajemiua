import { api } from "@/lib/api"
import type { Evenement } from "@/types"
import { heure } from "@/lib/dates"

/** Début de l'événement : date et heure si connues, sinon le jour seul */
export const debutEvenement = (e: Evenement): string => e.date_debut || e.date

/** Un événement sans heure de fin se termine à la fin de sa journée (Abidjan = UTC) */
function finEvenement(e: Evenement): number {
  if (e.date_fin) return new Date(e.date_fin).getTime()
  return new Date(`${debutEvenement(e).slice(0, 10)}T23:59:59Z`).getTime()
}

export const estPasse = (e: Evenement, maintenant = Date.now()): boolean => finEvenement(e) < maintenant

/** Du plus proche au plus lointain */
export const parDate = (a: Evenement, b: Evenement) =>
  new Date(debutEvenement(a)).getTime() - new Date(debutEvenement(b)).getTime()

export const horaireEvenement = (e: Evenement): string => {
  if (!e.date_debut) return ""
  return e.date_fin ? `${heure(e.date_debut)} – ${heure(e.date_fin)}` : heure(e.date_debut)
}

/** « 20:30 · Google Meet » */
export const resumeEvenement = (e: Evenement): string =>
  [e.date_debut ? heure(e.date_debut) : "", e.lieu_nom].filter(Boolean).join(" · ")

/** Pourquoi on ne peut pas s'inscrire (null = inscription possible) */
export function inscriptionImpossible(e: Evenement): "complet" | "fermee" | null {
  if (e.inscriptions_ouvertes === false) return "fermee"
  if (e.places_restantes === 0) return "complet"
  return null
}

export const LIBELLE_INSCRIPTION_IMPOSSIBLE = { complet: "Complet", fermee: "Inscriptions fermées" } as const

/** « 12 places restantes » (rien si le nombre de places n'est pas limité) */
export const placesRestantes = (e: Evenement): string | null =>
  e.places_restantes == null || e.places_restantes === 0
    ? null
    : `${e.places_restantes} place${e.places_restantes > 1 ? "s" : ""} restante${e.places_restantes > 1 ? "s" : ""}`

export const lienEvenement = (e: Evenement) => `/evenements#evt-${e.id}`

export const chargerEvenements = () => api.evenements.listerPublic()
