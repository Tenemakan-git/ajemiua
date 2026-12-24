/** Gestion des membres par le bureau (/auth/admin/users/) — permissions members:* */
import type { User } from "@/types"
import { http, liste } from "./client"
import { ErreurApi } from "./erreurs"

const BASE = "/auth/admin/users/"

export interface Identifiants {
  matricule: string
  password: string
}

export interface NouveauMembre {
  nom: string
  prenom: string
  telephone: string
  filiere?: string
  niveau?: string | null
  genre?: "M" | "F" | ""
  email?: string | null
  default_password?: string
  matricule?: string
}

export type ModificationMembre = Partial<Pick<User, "nom" | "prenom" | "telephone" | "filiere" | "niveau" | "genre" | "email" | "is_member">> & {
  roles_ids?: number[]
}

export interface ResultatImport {
  message: string
  created_count: number
  error_count: number
  created: { user: User; credentials: Identifiants }[]
  errors: { row: number; detail: string }[]
}

export const membres = {
  lister: (filtre?: { is_member?: boolean }) =>
    liste<User>(BASE, { auth: "oui", params: filtre, messageParDefaut: "Impossible de charger les membres." }),

  detail: (id: number) => http.get<User>(`${BASE}${id}/`, { auth: "oui" }),

  /** Crée le compte ; l'API génère le matricule et renvoie les identifiants de départ */
  creer: (donnees: NouveauMembre) =>
    http.post<{ user: User; credentials: Identifiants }>(BASE, donnees, {
      auth: "oui",
      messageParDefaut: "La création du membre a échoué.",
    }),

  modifier: (id: number, donnees: ModificationMembre) =>
    http.patch<User>(`${BASE}${id}/`, donnees, { auth: "oui", messageParDefaut: "La modification du membre a échoué." }),

  supprimer: (id: number) => http.delete(`${BASE}${id}/`, { auth: "oui", messageParDefaut: "La suppression a échoué." }),

  /** Remet le mot de passe provisoire (changement obligatoire à la prochaine connexion) et ferme ses sessions */
  reinitialiserMotDePasse: (id: number, default_password?: string) =>
    http.post<{ message: string; credentials: Identifiants }>(
      `${BASE}${id}/reset-password/`,
      default_password ? { default_password } : {},
      { auth: "oui", messageParDefaut: "La réinitialisation du mot de passe a échoué." },
    ),

  changerPhoto(id: number, photo: File) {
    const corps = new FormData()
    corps.append("photo", photo)
    return http.post<User>(`${BASE}${id}/photo/`, corps, { auth: "oui", messageParDefaut: "L'envoi de la photo a échoué." })
  },

  retirerPhoto: (id: number) =>
    http.delete<User>(`${BASE}${id}/photo/`, { auth: "oui", messageParDefaut: "Impossible de retirer la photo." }),

  /** Import Excel (.xlsx) ou CSV ; les erreurs ligne par ligne sont dans le résultat */
  importer(fichier: File, options?: { default_password?: string }) {
    const corps = new FormData()
    corps.append("file", fichier)
    if (options?.default_password) corps.append("default_password", options.default_password)
    return http
      .post<ResultatImport>(`${BASE}import-excel/`, corps, { auth: "oui", messageParDefaut: "L'import a échoué." })
      .catch((e: unknown) => {
        // Import refusé en entier : on ajoute les trois premières lignes fautives au message
        const lignes = e instanceof ErreurApi ? (e.contenu as { errors?: ResultatImport["errors"] })?.errors : undefined
        if (!e || !(e instanceof ErreurApi) || !Array.isArray(lignes) || !lignes.length) throw e
        const detail = lignes.slice(0, 3).map((l) => `ligne ${l.row} : ${l.detail}`).join(" · ")
        throw new ErreurApi(e.statut, `${e.message} (${detail})`, e.champs, e.contenu)
      })
  },
}
