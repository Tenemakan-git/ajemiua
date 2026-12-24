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

/** Lieu de prière signalé depuis le site, à vérifier par le bureau */
export interface SignalementEspace {
  id: number
  nom: string
  campus?: string | null
  lieu: string
  details?: string | null
  contact?: string | null
  statut: "nouveau" | "traite"
  created_at: string
}

const SIGNALEMENTS = "/api/signalements-espaces/"
export const signalements = {
  /** Formulaire public « Signaler un espace » */
  envoyer: (donnees: Pick<SignalementEspace, "nom" | "campus" | "lieu" | "details" | "contact">) =>
    http.post<{ id: number; detail: string }>(SIGNALEMENTS, donnees, { auth: "non", messageParDefaut: "L'envoi a échoué." }),
  lister: () => http.get<SignalementEspace[]>(SIGNALEMENTS, { auth: "oui", messageParDefaut: "Impossible de charger les signalements." }),
  marquer: (id: number, statut: SignalementEspace["statut"]) =>
    http.patch<SignalementEspace>(`${SIGNALEMENTS}${id}/`, { statut }, { auth: "oui", messageParDefaut: "La modification a échoué." }),
  supprimer: (id: number) => http.delete<void>(`${SIGNALEMENTS}${id}/`, { auth: "oui", messageParDefaut: "La suppression a échoué." }),
}

const espacesCrud = crud<EspacePriere, Partial<EspacePriere>>("/api/prayer-spaces/", "les espaces de prière")
export const espaces = {
  ...espacesCrud,
  /** Espaces visibles sur le site */
  listerPublic: () => espacesCrud.lister({ auth: "non" }),
}
