/**
 * Erreurs de l'API. Le back renvoie le format DRF : `{"detail": "…"}` ou `{"champ": ["…"]}`.
 * `ErreurApi` garde le message général ET les erreurs par champ, pour les formulaires.
 */
export class ErreurApi extends Error {
  constructor(
    /** code HTTP ; 0 = serveur injoignable */
    readonly statut: number,
    message: string,
    /** erreurs par champ, déjà réduites à leur premier message */
    readonly champs: Record<string, string> = {},
    /** corps brut de la réponse, pour les cas particuliers (erreurs d'import ligne par ligne…) */
    readonly contenu?: unknown,
  ) {
    super(message)
    this.name = "ErreurApi"
  }

  /** Erreur d'un champ du formulaire, s'il y en a une */
  champ(nom: string): string | undefined {
    return this.champs[nom]
  }
}

const premier = (v: unknown): string | null => {
  if (typeof v === "string") return v
  if (Array.isArray(v) && v.length) return premier(v[0])
  if (v && typeof v === "object") return premier(Object.values(v)[0])
  return null
}

const MESSAGES_STATUT: Record<number, string> = {
  403: "Tu n'as pas la permission de faire cette action.",
  404: "Élément introuvable.",
  413: "Le fichier est trop lourd.",
  429: "Trop de tentatives. Patiente une minute avant de réessayer.",
}

export function lireErreur(statut: number, contenu: unknown, parDefaut?: string): ErreurApi {
  const champs: Record<string, string> = {}
  let message: string | null = null

  if (contenu && typeof contenu === "object" && !Array.isArray(contenu)) {
    for (const [cle, valeur] of Object.entries(contenu as Record<string, unknown>)) {
      const texte = premier(valeur)
      if (!texte) continue
      if (cle === "detail" || cle === "message" || cle === "non_field_errors") message ??= texte
      else champs[cle] = texte
    }
    if (!message) {
      const [cle, texte] = Object.entries(champs)[0] ?? []
      if (cle) message = `${cle} : ${texte}`
    }
  } else {
    message = premier(contenu)
  }

  if (message?.startsWith("ThrottlerException")) message = MESSAGES_STATUT[429]
  if (!message && statut >= 500) message = "Le serveur a rencontré une erreur. Réessaie dans un instant."
  return new ErreurApi(statut, message || MESSAGES_STATUT[statut] || parDefaut || "Une erreur est survenue.", champs, contenu)
}

/** Message lisible pour n'importe quelle erreur attrapée dans un écran */
export function messageErreur(e: unknown, parDefaut = "Une erreur est survenue."): string {
  return e instanceof Error && e.message ? e.message : parDefaut
}
