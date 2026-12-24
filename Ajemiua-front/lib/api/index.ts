/**
 * Point d'entrée unique de l'API côté front.
 *
 *   import { api } from "@/lib/api"
 *   const evts = await api.evenements.lister()
 *   await api.membres.creer({ nom, prenom, telephone })
 *
 * Couches : jetons.ts (session) → client.ts (requête, jeton, rafraîchissement, erreurs)
 * → un module par domaine (auth, membres, adhesions, parametres, journal, contenus, priere, roles, statistiques, push).
 * Les erreurs sont des `ErreurApi` (message + erreurs par champ pour les formulaires).
 */
import { adhesions } from "./adhesions"
import { auth } from "./auth"
import { actualites, archives, evenements, galerie, inscriptions, rappels, ressources } from "./contenus"
import { journal } from "./journal"
import { membres } from "./membres"
import { parametres } from "./parametres"
import { espaces, horaires, signalements } from "./priere"
import { push } from "./push"
import { attributions, permissions, permissionsDesRoles, roles } from "./roles"
import { statistiques } from "./statistiques"

export const api = {
  auth,
  membres,
  adhesions,
  parametres,
  journal,
  evenements,
  inscriptions,
  actualites,
  archives,
  galerie,
  ressources,
  rappels,
  horaires,
  espaces,
  signalements,
  roles,
  attributions,
  permissions,
  permissionsDesRoles,
  statistiques,
  push,
}

export { destinationApresConnexion, type ModificationProfil } from "./auth"
export { API_BASE_URL, MODE_DEMO, http, requete, urlApi } from "./client"
export { ErreurApi, messageErreur } from "./erreurs"
export { urlMedia } from "./media"
export type { Identifiants, ModificationMembre, NouveauMembre, ResultatImport } from "./membres"
export type { NouvelleInscription } from "./contenus"
export type { EspacePriere, HorairesActuels, HorairesSaisis, SignalementEspace } from "./priere"
export type { StatistiquesBureau } from "./statistiques"
