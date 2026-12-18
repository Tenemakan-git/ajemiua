import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AppConfig } from 'src/config/app-config.service';
import { AUTH_STRATEGY } from '../auth.constants';
import { AuthService } from '../auth.service';
import type {
  AuthenticatedUser,
  JetonPayload,
} from '../types/authenticated-user';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, AUTH_STRATEGY.jwt) {
  constructor(
    config: AppConfig,
    private readonly auth: AuthService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.jwt.secret,
      algorithms: ['HS256'],
    });
  }

  /** Jeton d'accès valide → utilisateur actif avec ses rôles et permissions (sinon 401). */
  async validate(payload: JetonPayload): Promise<AuthenticatedUser | false> {
    return (await this.auth.depuisJetonAcces(payload)) ?? false;
  }
}
