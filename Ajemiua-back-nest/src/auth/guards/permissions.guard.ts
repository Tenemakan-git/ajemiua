import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  IS_PUBLIC_KEY,
  MOT_DE_PASSE_PROVISOIRE_KEY,
  PERMISSION_KEY,
} from 'src/shared/constants/auth.constants';
import { ErreurApi, interdit, nonAuthentifie } from 'src/shared/errors';
import { AuthenticatedUser, peut } from '../types/authenticated-user';

/**
 * Après JwtAuthGuard :
 *  1. tant que le mot de passe provisoire n'est pas changé, seules les routes @AvantChangementMotDePasse() passent ;
 *  2. les codes de @Permissions(...) sont tous exigés.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const cibles = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, cibles))
      return true;

    const user = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser | null }>().user;
    if (!user) throw nonAuthentifie();

    if (
      !user.utilisateur.passwordChanged &&
      !this.reflector.getAllAndOverride<boolean>(
        MOT_DE_PASSE_PROVISOIRE_KEY,
        cibles,
      )
    ) {
      throw new ErreurApi(
        403,
        'Vous devez changer votre mot de passe avant de continuer.',
        { code: 'password_change_required' },
      );
    }

    const codes =
      this.reflector.getAllAndOverride<string[]>(PERMISSION_KEY, cibles) ?? [];
    if (!codes.every((code) => peut(user, code))) throw interdit();
    return true;
  }
}
