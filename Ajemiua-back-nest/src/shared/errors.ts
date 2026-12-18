import { HttpException, HttpStatus } from '@nestjs/common';

/** Erreur simple au format `{"detail": "..."}` (avec champs en plus si besoin). */
export class ErreurApi extends HttpException {
  constructor(
    status: number,
    detail: string,
    extra: Record<string, unknown> = {},
  ) {
    super({ detail, ...extra }, status);
  }
}

/** Erreur de validation au format DRF `{"champ": ["message"]}` (400). */
export class ErreurChamps extends HttpException {
  constructor(erreurs: Record<string, string | string[]>) {
    const normalise: Record<string, string[]> = {};
    for (const [k, v] of Object.entries(erreurs))
      normalise[k] = Array.isArray(v) ? v : [v];
    super(normalise, HttpStatus.BAD_REQUEST);
  }
}

export const requeteInvalide = (
  detail: string,
  extra: Record<string, unknown> = {},
) => new ErreurApi(400, detail, extra);
export const introuvable = (detail = 'Introuvable.') =>
  new ErreurApi(404, detail);
export const interdit = (
  detail = "Vous n'avez pas la permission d'effectuer cette action.",
) => new ErreurApi(403, detail);
export const nonAuthentifie = (
  detail = "Informations d'authentification non fournies.",
) => new ErreurApi(401, detail);
