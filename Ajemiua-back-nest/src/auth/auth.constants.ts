export const AUTH_STRATEGY = {
  jwt: 'jwt',
} as const;

/** Limite des routes sensibles (connexion, changement de mot de passe) : 10 essais par minute. */
export const LIMITE_CONNEXION = { default: { limit: 10, ttl: 60_000 } };
