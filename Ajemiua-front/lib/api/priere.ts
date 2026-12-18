import { API_ENDPOINTS, getApiUrl, getAuthHeaders } from "@/configs/config"
import { authFetch } from "@/lib/api/auth-fetch"
import type { PrayerSpace, PrayerTimeConfig } from "@/types"

/** Espace de prière tel que le renvoie l'API au bureau (avec son statut de publication) */
export type EspacePriere = PrayerSpace & { is_active?: boolean }

export type HorairesSaisis = Omit<PrayerTimeConfig, "id" | "created_at" | "updated_at">

/** `{"detail": "..."}` ou `{"fajr": ["..."]}` → une phrase lisible */
async function lireErreur(reponse: Response, defaut: string): Promise<string> {
  const corps = await reponse.json().catch(() => null)
  if (!corps || typeof corps !== "object") return defaut
  if (typeof corps.detail === "string") return corps.detail
  const [champ, valeur] = Object.entries(corps)[0] ?? []
  if (!champ) return defaut
  return `${champ} : ${Array.isArray(valeur) ? valeur[0] : String(valeur)}`
}

async function lister<T>(endpoint: string, message: string): Promise<T[]> {
  // Avec le jeton, l'API renvoie aussi les éléments masqués (permission `*:read`)
  const reponse = await authFetch(getApiUrl(endpoint), { method: "GET", headers: getAuthHeaders() })
  if (!reponse.ok) throw new Error(message)
  const data = await reponse.json()
  return Array.isArray(data) ? data : data.results || []
}

/**
 * Écran « Horaires et espaces de prière » du bureau : lectures authentifiées (éléments masqués compris)
 * et écriture des grilles d'horaires avec les erreurs de champ de l'API.
 * Les écritures des espaces passent par DataService.
 */
export class PriereService {
  static listerHoraires(): Promise<PrayerTimeConfig[]> {
    return lister(API_ENDPOINTS.PRAYER_TIMES, "Impossible de charger les horaires de prière")
  }

  static listerEspaces(): Promise<EspacePriere[]> {
    return lister(API_ENDPOINTS.PRAYER_SPACES, "Impossible de charger les espaces de prière")
  }

  /** Crée une grille (sans `id`) ou modifie la grille `id` */
  static async enregistrerHoraires(donnees: HorairesSaisis, id?: number): Promise<PrayerTimeConfig> {
    const url = getApiUrl(id ? `${API_ENDPOINTS.PRAYER_TIMES}${id}/` : API_ENDPOINTS.PRAYER_TIMES)
    const reponse = await authFetch(url, {
      method: id ? "PATCH" : "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(donnees),
    })
    if (!reponse.ok) throw new Error(await lireErreur(reponse, "Impossible d'enregistrer les horaires"))
    return reponse.json()
  }

  static async supprimerHoraires(id: number): Promise<void> {
    const reponse = await authFetch(getApiUrl(`${API_ENDPOINTS.PRAYER_TIMES}${id}/`), {
      method: "DELETE",
      headers: getAuthHeaders(),
    })
    if (!reponse.ok) throw new Error(await lireErreur(reponse, "Impossible de supprimer la grille"))
  }
}
