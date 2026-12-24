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
export function inscriptionImpossible(e: Evenement): "libre" | "bientot" | "complet" | "fermee" | null {
  if (e.mode_inscription === "libre") return "libre"
  if (e.inscriptions_ouvertes === false) return "fermee"
  if (e.ouverture_inscriptions && new Date(e.ouverture_inscriptions).getTime() > Date.now()) return "bientot"
  if (e.places_restantes === 0) return "complet"
  return null
}

export const LIBELLE_INSCRIPTION_IMPOSSIBLE = {
  libre: "Entrée libre",
  bientot: "Bientôt",
  complet: "Complet",
  fermee: "Inscriptions fermées",
} as const

/** « Inscriptions le 12 janvier à 10:00 » (pour l'état « Bientôt ») */
export const ouvertureInscriptions = (e: Evenement): string | null =>
  e.ouverture_inscriptions
    ? `Inscriptions le ${new Intl.DateTimeFormat("fr-FR", { timeZone: e.timezone || "Africa/Abidjan", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(e.ouverture_inscriptions))}`
    : null

/** « 12 places restantes » (rien si le nombre de places n'est pas limité) */
export const placesRestantes = (e: Evenement): string | null =>
  e.places_restantes == null || e.places_restantes === 0
    ? null
    : `${e.places_restantes} place${e.places_restantes > 1 ? "s" : ""} restante${e.places_restantes > 1 ? "s" : ""}`

export const lienEvenement = (e: Evenement) => `/evenements#evt-${e.id}`

export const chargerEvenements = () => api.evenements.listerPublic()
