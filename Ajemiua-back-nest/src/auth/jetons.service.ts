import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import { AppConfig } from 'src/config/app-config.service';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { ParametresService } from 'src/resources/parametres/parametres.service';
import type { JetonPayload } from './types/authenticated-user';

export class JetonInvalide extends Error {}

/**
 * Jetons JWT HS256 (claims token_type / jti / user_id, lus par le front).
 * Les jetons de rafraîchissement sont enregistrés (table jetons_rafraichissement) :
 * rotation à chaque utilisation, révocation à la déconnexion.
 */
@Injectable()
export class JetonsService {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
    private readonly parametres: ParametresService,
  ) {}

  private signer(
    utilisateurId: number,
    type: 'access' | 'refresh',
    dureeSecondes: number,
  ) {
    const iat = Math.floor(Date.now() / 1000);
    const payload: JetonPayload = {
      token_type: type,
      exp: iat + dureeSecondes,
      iat,
      jti: randomUUID().replace(/-/g, ''),
      user_id: utilisateurId,
    };
    return { jeton: this.jwt.sign(payload), payload };
  }

  verifier(jeton: string, attendu: 'access' | 'refresh'): JetonPayload {
    let payload: JetonPayload;
    try {
      payload = this.jwt.verify<JetonPayload>(jeton);
    } catch {
      throw new JetonInvalide();
    }
    if (
      payload.token_type !== attendu ||
      !payload.jti ||
      payload.user_id === undefined
    )
      throw new JetonInvalide();
    return payload;
  }

  utilisateurDe(payload: JetonPayload): number {
    const id = String(payload.user_id);
    if (!/^\d{1,9}$/.test(id)) throw new JetonInvalide();
    return Number(id);
  }

  async emettrePaire(
    utilisateurId: number,
  ): Promise<{ refresh: string; access: string }> {
    // Durée d'une session sans activité : réglage « Sécurité » du bureau
    const { dureeSessionJours } = await this.parametres.lire();
    const refresh = this.signer(
      utilisateurId,
      'refresh',
      dureeSessionJours * 24 * 3600,
    );
    const access = this.signer(
      utilisateurId,
      'access',
      this.config.jwt.accessTtlSeconds,
    );
    await this.prisma.jetonRafraichissement.create({
      data: {
        jti: refresh.payload.jti,
        utilisateurId,
        expiresAt: new Date(refresh.payload.exp * 1000),
      },
    });
    return { refresh: refresh.jeton, access: access.jeton };
  }

  /** Vrai si le jeton est inconnu ou déjà révoqué. */
  async estRevoque(jti: string): Promise<boolean> {
    const jeton = await this.prisma.jetonRafraichissement.findUnique({
      where: { jti },
    });
    return !jeton || jeton.revokedAt !== null;
  }

  async revoquer(payload: JetonPayload) {
    await this.prisma.jetonRafraichissement.updateMany({
      where: { jti: payload.jti, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
