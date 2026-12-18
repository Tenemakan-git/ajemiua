// Configuration de l'API backend.
// Les chemins des routes sont dans les modules de lib/api (un par domaine) ; ici, seulement l'environnement.

/** En production (Vercel), NEXT_PUBLIC_API_BASE_URL doit pointer vers l'API NestJS hébergée sur Coolify */
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"

/** Clé publique facultative envoyée avec l'enregistrement des appareils push (en-tête X-Push-Key) */
export const getPushPublicKey = (): string | null => {
  const g = globalThis as unknown as { __PUSH_PUBLIC_KEY__?: string }
  const v = g.__PUSH_PUBLIC_KEY__ || process.env.NEXT_PUBLIC_PUSH_PUBLIC_KEY || null
  return v ? String(v) : null
}
