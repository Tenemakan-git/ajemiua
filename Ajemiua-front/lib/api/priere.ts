/** Horaires et espaces de prière */
import type { PrayerSpace, PrayerTimeConfig } from "@/types"
import { crud, http } from "./client"

/** Espace de prière tel que le renvoie l'API au bureau (avec son statut de publication) */
export type EspacePriere = PrayerSpace & { is_active?: boolean }

export type HorairesSaisis = Omit<PrayerTimeConfig, "id" | "created_at" | "updated_at">

/** Horaires du jour tels que les renvoie /current/ (objet vide si aucune grille active) */
export type HorairesActuels = Partial<PrayerTimeConfig>

const horairesCrud = crud<PrayerTimeConfig, HorairesSaisis, Partial<HorairesSaisis>>("/api/prayer-times/", "les horaires de prière")
export const horaires = {
  ...horairesCrud,
  /** Grille active la plus récente (site public) */
  actuels: () => http.get<HorairesActuels>("/api/prayer-times/current/", { auth: "non" }),
  /** Crée une grille (sans `id`) ou modifie la grille `id` */
  enregistrer: (donnees: HorairesSaisis, id?: number) => (id ? horairesCrud.modifier(id, donnees) : horairesCrud.creer(donnees)),
}

const espacesCrud = crud<EspacePriere, Partial<EspacePriere>>("/api/prayer-spaces/", "les espaces de prière")
export const espaces = {
  ...espacesCrud,
  /** Espaces visibles sur le site */
  listerPublic: () => espacesCrud.lister({ auth: "non" }),
}
