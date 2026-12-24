/** Réglages de l'association (/api/parametres/) — permissions settings:read et settings:update */
import { http } from "./client"

const BASE = "/api/parametres/"

/** Lisible par tous : coordonnées du pied de page et ouverture des adhésions */
export interface ParametresPublics {
  nom_complet: string
  sigle: string
  email_contact: string | null
  telephone: string | null
  adresse: string | null
  facebook: string | null
  whatsapp: string | null
  adhesions_ouvertes: boolean
  /** Signature des cartes de membre */
  nom_president: string | null
  /** « 2026-2027 » */
  annee_universitaire: string | null
}

export interface Parametres extends ParametresPublics {
  validation_demandes: boolean
  changement_mot_de_passe: boolean
  mot_de_passe_initial: string
  notif_evenement: boolean
  notif_actualite: boolean
  rappel_avant_evenement: boolean
  rappel_du_jour: boolean
  heure_rappel_du_jour: string
  rentree: string | null
  fin_annee: string | null
  duree_session_jours: number
  tentatives_max: number
  duree_blocage_minutes: number
  alerte_connexion: boolean
  updated_at?: string
}

export const parametres = {
  publics: () => http.get<ParametresPublics>(`${BASE}publics/`, { auth: "non" }),
  detail: () => http.get<Parametres>(BASE, { auth: "oui", messageParDefaut: "Impossible de charger les paramètres." }),
  modifier: (donnees: Partial<Parametres>) =>
    http.patch<Parametres>(BASE, donnees, { auth: "oui", messageParDefaut: "L'enregistrement a échoué." }),
  /** Ferme toutes les sessions, y compris la sienne */
  deconnecterTous: () =>
    http.post<{ message: string; sessions: number }>(`${BASE}deconnecter-tous/`, undefined, { auth: "oui" }),
}
