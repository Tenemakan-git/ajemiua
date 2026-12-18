import { API_ENDPOINTS, getApiUrl, getAuthHeaders } from "@/configs/config"
import { authFetch } from "@/lib/api/auth-fetch"
import type { Role, UserRole } from "@/types"

/** `{"detail": "..."}` ou `{"type": ["..."]}` → une phrase lisible */
async function lireErreur(reponse: Response, defaut: string): Promise<string> {
  const corps = await reponse.json().catch(() => null)
  if (!corps || typeof corps !== "object") return defaut
  if (typeof corps.detail === "string") return corps.detail
  const valeur = Object.values(corps)[0]
  if (Array.isArray(valeur) && typeof valeur[0] === "string") return valeur[0]
  return typeof valeur === "string" ? valeur : defaut
}

async function envoyer<T>(chemin: string, methode: string, defaut: string, corps?: unknown): Promise<T> {
  const reponse = await authFetch(getApiUrl(chemin), {
    method: methode,
    headers: getAuthHeaders(),
    body: corps === undefined ? undefined : JSON.stringify(corps),
  })
  if (!reponse.ok) throw new Error(await lireErreur(reponse, defaut))
  return (reponse.status === 204 ? undefined : await reponse.json()) as T
}

/** Écritures sur les rôles et leurs titulaires (lectures : DataService.getRoles / getUserRoles) */
export class RolesService {
  static creer(type: string): Promise<Role> {
    return envoyer(API_ENDPOINTS.ROLES, "POST", "Impossible de créer le rôle", { type })
  }

  /** Le rôle `admin` ne peut pas être renommé (refusé par l'API) */
  static renommer(id: number, type: string): Promise<Role> {
    return envoyer(`${API_ENDPOINTS.ROLES}${id}/`, "PATCH", "Impossible de renommer le rôle", { type })
  }

  /** Le rôle `admin` ne peut pas être supprimé (refusé par l'API) */
  static supprimer(id: number): Promise<void> {
    return envoyer(`${API_ENDPOINTS.ROLES}${id}/`, "DELETE", "Impossible de supprimer le rôle")
  }

  /** Donne le rôle à un membre (pas à soi-même) */
  static attribuer(user: number, role: number): Promise<UserRole> {
    return envoyer(API_ENDPOINTS.USER_ROLES, "POST", "Impossible d'attribuer le rôle", { user, role })
  }

  /** Retire le rôle à un membre : `lien` est l'id renvoyé par /api/userroles/ */
  static retirer(lien: number): Promise<void> {
    return envoyer(`${API_ENDPOINTS.USER_ROLES}${lien}/`, "DELETE", "Impossible de retirer le rôle")
  }
}
