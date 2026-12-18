/**
 * Contenus publiés par le bureau : événements, inscriptions, actualités, galerie, ressources, rappels.
 *
 * Règle des listes : `lister()` lit avec le jeton s'il y en a un (le bureau voit alors aussi
 * les éléments masqués, brouillons ou archivés selon ses droits) ; `listerPublic()` lit sans
 * jeton, pour les pages du site, afin qu'un membre du bureau voie le site comme un visiteur.
 * Création et modification attendent un FormData (fichiers) ou un objet (JSON).
 */
import type {
  Actualite,
  Evenement,
  GalerieMedia,
  InscriptionEvenement,
  RappelIslamique,
  RessourceIslamique,
} from "@/types"
import { crud, http, liste } from "./client"

/* ------------------------------------------------------------------ événements */

export const evenements = crud<Evenement, FormData>("/api/evenements/", "les événements")

const INSCRIPTIONS = "/api/inscriptions-evenement/"

export interface NouvelleInscription {
  evenement: number
  /** pour un invité non connecté */
  nom_complet?: string
  email?: string
  telephone?: string
}

export const inscriptions = {
  /** Inscrits d'un événement, ou toutes les inscriptions si `evenement` est omis (events:read) */
  lister: (evenement?: number) =>
    liste<InscriptionEvenement>(INSCRIPTIONS, {
      auth: "oui",
      params: { evenement },
      messageParDefaut: "Impossible de charger les inscrits.",
    }),
  /** Inscriptions du membre connecté */
  miennes: () =>
    liste<InscriptionEvenement>(`${INSCRIPTIONS}mine/`, { auth: "oui", messageParDefaut: "Impossible de charger tes inscriptions." }),
  /** Inscription d'un membre connecté ({evenement}) ou d'un invité ({evenement, nom_complet, email}) */
  inscrire: (donnees: NouvelleInscription) =>
    http.post<InscriptionEvenement>(INSCRIPTIONS, donnees, { messageParDefaut: "L'inscription a échoué." }),
  supprimer: (id: number) => http.delete(`${INSCRIPTIONS}${id}/`, { auth: "oui", messageParDefaut: "La suppression a échoué." }),
}

/* ------------------------------------------------------------------ actualités */

export const actualites = crud<Actualite, FormData>("/api/actualites/", "les actualités")

/* ------------------------------------------------------------------ galerie */

const galerieCrud = crud<GalerieMedia, FormData>("/api/galerie/", "la galerie")
export const galerie = {
  ...galerieCrud,
  /** Médias visibles sur le site */
  listerPublic: () => galerieCrud.lister({ auth: "non" }),
}

/* ------------------------------------------------------------------ ressources */

const ressourcesCrud = crud<RessourceIslamique, FormData>("/api/ressourceislamique/", "la bibliothèque")
export const ressources = {
  ...ressourcesCrud,
  /** Ressources publiées seulement */
  listerPublic: () => ressourcesCrud.lister({ auth: "non" }),
  detailPublic: (id: number) => ressourcesCrud.detail(id, { auth: "non" }),
}

/* ------------------------------------------------------------------ rappels */

const rappelsCrud = crud<RappelIslamique, FormData | Partial<RappelIslamique>>("/api/rappel-islamique/", "les rappels")
export const rappels = {
  ...rappelsCrud,
  listerPublic: () => rappelsCrud.lister({ auth: "non" }),
}
