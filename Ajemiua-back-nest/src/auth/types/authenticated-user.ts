import type { Utilisateur } from 'src/generated/prisma/client';

export interface RoleResume {
  id: number;
  type: string;
  auteurId: number | null;
}

/** Utilisateur attaché à la requête par la stratégie JWT, avec ses rôles et ses codes de permission. */
export interface AuthenticatedUser {
  id: number;
  utilisateur: Utilisateur;
  roles: RoleResume[];
  /** Codes `module:action` triés (tous les codes pour le rôle admin). */
  permissions: string[];
  /** A le rôle « admin ». */
  isAdmin: boolean;
}

/** Contenu d'un jeton JWT. */
export interface JetonPayload {
  token_type: 'access' | 'refresh';
  exp: number;
  iat: number;
  jti: string;
  user_id: number | string;
}

/** Vrai si l'utilisateur a ce code de permission. */
export function peut(
  user: AuthenticatedUser | null | undefined,
  code: string,
): boolean {
  return !!user && user.permissions.includes(code);
}
