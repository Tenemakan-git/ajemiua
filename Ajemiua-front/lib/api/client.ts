/**
 * Client HTTP unique de l'API AJEMIUA.
 *
 * Tous les appels passent par `requete()` : URL de base, jeton d'accès, rafraîchissement
 * automatique sur 401 (une seule fois, partagé entre les appels simultanés), corps JSON ou
 * multipart, lecture des erreurs au format DRF. Les modules de domaine (evenements.ts,
 * membres.ts…) n'utilisent que ce fichier : aucun écran n'appelle `fetch` directement.
 */
import { ErreurApi, lireErreur } from "./erreurs"
import { jetons } from "./jetons"

import { API_BASE_URL } from "@/configs/config"
export { API_BASE_URL }

/**
 * Mode démo (NEXT_PUBLIC_DEMO=1) : aucun appel réseau, un faux serveur (lib/api/demo) répond avec
 * des données fictives gardées dans le navigateur. Sans la variable, ce code n'est jamais chargé.
 */
export const MODE_DEMO = process.env.NEXT_PUBLIC_DEMO === "1"

/** Quand joindre le jeton : `si-connecte` (défaut), `oui` (obligatoire), `non` (lecture publique) */
export type Authentification = "si-connecte" | "oui" | "non"

export interface OptionsRequete {
  methode?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
  /** objet → JSON ; FormData → multipart */
  corps?: unknown
  /** paramètres de requête (les valeurs vides sont ignorées) */
  params?: Record<string, string | number | boolean | null | undefined>
  auth?: Authentification
  entetes?: Record<string, string>
  /** message si l'API ne renvoie rien d'exploitable */
  messageParDefaut?: string
  /** options passées à fetch (cache Next.js côté serveur, signal…) */
  init?: Omit<RequestInit, "method" | "body" | "headers">
}

export function urlApi(chemin: string, params?: OptionsRequete["params"]): string {
  const url = `${API_BASE_URL}${chemin}`
  if (!params) return url
  const qs = new URLSearchParams()
  for (const [cle, valeur] of Object.entries(params)) {
    if (valeur !== undefined && valeur !== null && valeur !== "") qs.set(cle, String(valeur))
  }
  const s = qs.toString()
  return s ? `${url}?${s}` : url
}

/* ------------------------------------------------------------------ session */

let rafraichissement: Promise<string | null> | null = null

/** Échange le jeton de rafraîchissement contre un nouveau jeton d'accès (un seul appel à la fois). */
export function rafraichirJeton(): Promise<string | null> {
  if (MODE_DEMO) return Promise.resolve(jetons.acces())
  if (!rafraichissement) {
    rafraichissement = (async () => {
      const refresh = jetons.rafraichissement()
      if (!refresh) return null
      try {
        const reponse = await fetch(urlApi("/token/refresh/"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh }),
        })
        if (!reponse.ok) return null
        const data = (await reponse.json()) as { access?: string; refresh?: string }
        if (!data.access) return null
        jetons.enregistrer(data.access, data.refresh ?? refresh)
        return data.access
      } catch {
        return null
      }
    })().finally(() => {
      rafraichissement = null
    })
  }
  return rafraichissement
}

/** Session expirée : on efface tout et on prévient l'application (AuthContext redirige). */
function sessionExpiree() {
  jetons.effacer()
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("auth:logout", { detail: { reason: "expired" } }))
  }
}

/* ------------------------------------------------------------------ requête */

export async function requete<T = unknown>(chemin: string, options: OptionsRequete = {}): Promise<T> {
  if (MODE_DEMO) {
    const { repondre } = await import("./demo/serveur")
    return repondre<T>(chemin, options)
  }
  const { methode = "GET", corps, params, auth = "si-connecte", entetes, messageParDefaut, init } = options
  const multipart = typeof FormData !== "undefined" && corps instanceof FormData

  const envoyer = (jeton: string | null) => {
    const headers: Record<string, string> = { Accept: "application/json", ...entetes }
    if (corps !== undefined && !multipart) headers["Content-Type"] = "application/json"
    if (jeton && auth !== "non") headers.Authorization = `Bearer ${jeton}`
    return fetch(urlApi(chemin, params), {
      ...init,
      method: methode,
      headers,
      body: corps === undefined ? undefined : multipart ? (corps as FormData) : JSON.stringify(corps),
    })
  }

  let jeton = auth === "non" ? null : jetons.acces()
  if (auth === "oui" && !jeton) jeton = await rafraichirJeton()

  let reponse: Response
  try {
    reponse = await envoyer(jeton)
    if (reponse.status === 401 && auth !== "non" && jetons.rafraichissement()) {
      const nouveau = await rafraichirJeton()
      if (nouveau) reponse = await envoyer(nouveau)
      else sessionExpiree()
    }
  } catch {
    throw new ErreurApi(0, "Connexion au serveur impossible. Vérifie ta connexion internet.")
  }

  if (!reponse.ok) {
    if (reponse.status === 401 && auth !== "non" && jeton) sessionExpiree()
    const contenu = await reponse.json().catch(() => null)
    throw lireErreur(reponse.status, contenu, messageParDefaut)
  }

  if (reponse.status === 204) return undefined as T
  const texte = await reponse.text()
  return (texte ? JSON.parse(texte) : undefined) as T
}

/** Les listes de l'API sont des tableaux, ou `{results: [...]}` si paginées */
export async function liste<T>(chemin: string, options?: OptionsRequete): Promise<T[]> {
  const data = await requete<T[] | { results?: T[] }>(chemin, options)
  return Array.isArray(data) ? data : data?.results ?? []
}

/** Raccourcis */
export const http = {
  get: <T>(chemin: string, options?: Omit<OptionsRequete, "methode" | "corps">) => requete<T>(chemin, options),
  liste,
  post: <T>(chemin: string, corps?: unknown, options?: Omit<OptionsRequete, "methode" | "corps">) =>
    requete<T>(chemin, { ...options, methode: "POST", corps }),
  patch: <T>(chemin: string, corps?: unknown, options?: Omit<OptionsRequete, "methode" | "corps">) =>
    requete<T>(chemin, { ...options, methode: "PATCH", corps }),
  put: <T>(chemin: string, corps?: unknown, options?: Omit<OptionsRequete, "methode" | "corps">) =>
    requete<T>(chemin, { ...options, methode: "PUT", corps }),
  delete: <T = void>(chemin: string, options?: Omit<OptionsRequete, "methode" | "corps">) =>
    requete<T>(chemin, { ...options, methode: "DELETE" }),
}

/** Fabrique les opérations CRUD d'une ressource REST `/api/<nom>/` */
export function crud<T, Creation = FormData | Partial<T>, Modification = Creation>(base: string, libelle: string) {
  return {
    lister: (options?: OptionsRequete) =>
      liste<T>(base, { messageParDefaut: `Impossible de charger ${libelle}.`, ...options }),
    detail: (id: number | string, options?: OptionsRequete) =>
      http.get<T>(`${base}${id}/`, { messageParDefaut: `Élément introuvable (${libelle}).`, ...options }),
    creer: (donnees: Creation) => http.post<T>(base, donnees, { auth: "oui", messageParDefaut: "La création a échoué." }),
    modifier: (id: number | string, donnees: Modification) =>
      http.patch<T>(`${base}${id}/`, donnees, { auth: "oui", messageParDefaut: "La modification a échoué." }),
    supprimer: (id: number | string) => http.delete(`${base}${id}/`, { auth: "oui", messageParDefaut: "La suppression a échoué." }),
  }
}
