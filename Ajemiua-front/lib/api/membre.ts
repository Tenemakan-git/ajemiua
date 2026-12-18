import { API_ENDPOINTS, getApiUrl, getAuthHeaders } from "@/configs/config"
import { authFetch } from "@/lib/api/auth-fetch"
import type { User } from "@/types"

/** Champs qu'un membre peut modifier lui-même (PATCH /user/) */
export type ModificationProfil = Partial<Pick<User, "nom" | "prenom" | "telephone">>

/** Erreur de l'API avec, si elle en renvoie, les messages par champ ({"champ": ["..."]}) */
export class ErreurFormulaire extends Error {
  constructor(
    message: string,
    public champs: Record<string, string> = {},
  ) {
    super(message)
  }
}

async function lireErreur(reponse: Response, defaut: string): Promise<ErreurFormulaire> {
  const corps = await reponse.json().catch(() => null)
  const champs: Record<string, string> = {}
  if (corps && typeof corps === "object") {
    for (const [cle, valeur] of Object.entries(corps)) {
      if (cle === "detail" || cle === "code") continue
      const texte = Array.isArray(valeur) ? valeur.join(" ") : typeof valeur === "string" ? valeur : ""
      if (texte) champs[cle] = texte
    }
  }
  const detail = typeof corps?.detail === "string" ? corps.detail : Object.values(champs)[0]
  return new ErreurFormulaire(detail || defaut, champs)
}

export class MembreService {
  /** Met à jour nom, prénom ou téléphone du membre connecté */
  static async modifierProfil(donnees: ModificationProfil): Promise<User> {
    const reponse = await authFetch(getApiUrl(API_ENDPOINTS.USER_INFO), {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify(donnees),
    })
    if (!reponse.ok) throw await lireErreur(reponse, "Impossible d'enregistrer vos informations.")
    return reponse.json()
  }

  /** Codes de permission du membre connecté (vide pour un simple membre) */
  static async mesPermissions(): Promise<string[]> {
    const reponse = await authFetch(getApiUrl(API_ENDPOINTS.USER_PERMISSIONS), {
      method: "GET",
      headers: getAuthHeaders(),
    })
    if (!reponse.ok) return []
    const codes = await reponse.json().catch(() => [])
    return Array.isArray(codes) ? codes : []
  }
}

/**
 * Où envoyer quelqu'un qui vient de se connecter :
 * changement de mot de passe d'abord, puis l'espace bureau s'il y a des droits, sinon Mon espace.
 */
export async function destinationApresConnexion(user: Pick<User, "is_admin" | "password_changed">): Promise<string> {
  if (user.password_changed === false) return "/authentification/change-password"
  if (user.is_admin) return "/dashboard"
  const codes = await MembreService.mesPermissions().catch(() => [])
  return codes.length > 0 ? "/dashboard" : "/profil"
}
