import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import type { Request } from 'express';
import { IS_PUBLIC_KEY } from 'src/shared/constants/auth.constants';
import { ErreurApi, nonAuthentifie } from 'src/shared/errors';
import { AUTH_STRATEGY } from '../auth.constants';

/**
 * Garde globale : toute route exige un jeton d'accès valide, sauf celles marquées @Public().
 * Sur une route publique, un jeton fourni est quand même lu (et un jeton invalide renvoie 401,
 * comme DRF, pour que le front le rafraîchisse).
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard(AUTH_STRATEGY.jwt) {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: unknown }>();
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const aUnJeton = /^Bearer\s+\S+/i.test(request.headers.authorization ?? '');
    if (!aUnJeton) {
      if (isPublic) {
        (request as { user?: unknown }).user = null;
        return true;
      }
      throw nonAuthentifie();
    }
    return super.canActivate(context);
  }

  handleRequest<T>(err: unknown, user: T): T {
    if (err || !user)
      throw new ErreurApi(401, 'Le jeton est invalide ou expiré.', {
        code: 'token_not_valid',
      });
    return user;
  }
}
