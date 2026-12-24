/** Demandes d'adhésion : envoi public, traitement par le bureau (members:read, members:create) */
import type { DemandeAdhesion } from "@/types"
import { http, liste } from "./client"
import type { Identifiants } from "./membres"

const BASE = "/api/adhesions/"

export type NouvelleDemande = Pick<DemandeAdhesion, "nom" | "prenom" | "telephone" | "email" | "filiere" | "niveau" | "genre"> & {
  consentement: boolean
}

export interface ReponseDemande {
  statut: "en_attente" | "validee"
  message: string
  /** seulement si le bureau a désactivé la validation des demandes : le compte est créé aussitôt */
  credentials?: Identifiants
}

export const adhesions = {
  envoyer: (donnees: NouvelleDemande) =>
    http.post<ReponseDemande>(BASE, donnees, { auth: "non", messageParDefaut: "L'envoi de la demande a échoué." }),
  lister: () => liste<DemandeAdhesion>(BASE, { auth: "oui", messageParDefaut: "Impossible de charger les demandes." }),
  /** Crée le compte et renvoie les identifiants à transmettre */
  valider: (id: number) =>
    http.post<{ demande: DemandeAdhesion; credentials: Identifiants }>(`${BASE}${id}/valider/`, undefined, {
      auth: "oui",
      messageParDefaut: "La validation a échoué.",
    }),
  refuser: (id: number, motif?: string) =>
    http.post<DemandeAdhesion>(`${BASE}${id}/refuser/`, { motif: motif || null }, { auth: "oui", messageParDefaut: "Le refus a échoué." }),
}
