import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthenticatedUser } from 'src/auth/types/authenticated-user';

/** Utilisateur connecté, ou `null` sur une route publique appelée sans jeton. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser | null => {
    const request = ctx
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser | null }>();
    return request.user ?? null;
  },
);
