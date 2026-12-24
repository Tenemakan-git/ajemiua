import { Global, Injectable, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';

const texte = (v: unknown): string =>
  typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean'
    ? String(v).trim()
    : '';
const nombre = (v: unknown, defaut: number): number => {
  const n = Number(texte(v));
  return texte(v) && Number.isFinite(n) ? n : defaut;
};
const booleen = (v: unknown, defaut: boolean): boolean => {
  const s = texte(v).toLowerCase();
  if (!s) return defaut;
  return ['1', 'true', 'yes', 'on', 'oui'].includes(s);
};
const liste = (v: unknown): string[] =>
  texte(v)
    .split(',')
    .map((x) => x.trim().replace(/\/$/, ''))
    .filter(Boolean);

/**
 * Lecture typée de la configuration YAML (src/config/yml), avec les valeurs par défaut et les contrôles
 * de démarrage : en production, JWT_SECRET (32 caractères minimum) et DATABASE_URL sont obligatoires.
 */
@Injectable()
export class AppConfig {
  private readonly logger = new Logger('Config');
  readonly isProduction: boolean;
  readonly port: number;
  readonly publicUrl: string;
  readonly siteUrl: string;
  readonly timezone: string;
  readonly corsOrigins: string[];
  readonly databaseUrl: string;
  readonly jwt: {
    secret: string;
    genere: boolean;
    accessTtlSeconds: number;
    refreshTtlSeconds: number;
  };
  readonly comptes: { motDePasseParDefaut: string; coutBcrypt: number };
  readonly stockage: {
    dossier: string;
    cloudinary: { cloudName: string; apiKey: string; apiSecret: string };
  };
  readonly push: {
    serviceAccountJson: string;
    serviceAccountFile: string;
    publicKey: string;
  };
  readonly swagger: boolean;

  constructor(config: ConfigService) {
    this.isProduction = config.get<string>('app.env') === 'prod';
    this.port = nombre(config.get('app.port'), 8000);
    this.publicUrl = (
      texte(config.get('app.publicUrl')) || `http://localhost:${this.port}`
    ).replace(/\/$/, '');
    this.siteUrl = (
      texte(config.get('app.siteUrl')) || 'https://ajemiua-front.vercel.app'
    ).replace(/\/$/, '');
    this.timezone = texte(config.get('app.timezone')) || 'Africa/Abidjan';
    this.corsOrigins = liste(config.get('cors.origins'));
    if (!this.corsOrigins.length)
      this.corsOrigins = ['https://ajemiua-front.vercel.app'];

    this.databaseUrl = texte(config.get('database.url'));
    if (!this.databaseUrl) {
      throw new Error(
        'DATABASE_URL (PostgreSQL) est obligatoire. Voir .env.example.',
      );
    }

    let secret = texte(config.get('jwt.secret'));
    let genere = false;
    if (!secret) {
      if (this.isProduction) {
        throw new Error(
          "JWT_SECRET est obligatoire en production. Générez-en une avec : node -e \"console.log(require('crypto').randomBytes(48).toString('base64url'))\"",
        );
      }
      secret = randomBytes(48).toString('base64url');
      genere = true;
    } else if (this.isProduction && secret.length < 32) {
      throw new Error(
        'JWT_SECRET doit faire au moins 32 caractères en production.',
      );
    }
    this.jwt = {
      secret,
      genere,
      accessTtlSeconds: nombre(config.get('jwt.accessTtlMinutes'), 15) * 60,
      refreshTtlSeconds:
        nombre(config.get('jwt.refreshTtlDays'), 14) * 24 * 3600,
    };

    this.comptes = {
      motDePasseParDefaut:
        texte(config.get('comptes.motDePasseParDefaut')) || 'Etudiant123',
      coutBcrypt: nombre(config.get('comptes.coutBcrypt'), 12),
    };
    this.stockage = {
      dossier: texte(config.get('stockage.dossier')) || 'uploads',
      cloudinary: {
        cloudName: texte(config.get('stockage.cloudinary.cloudName')),
        apiKey: texte(config.get('stockage.cloudinary.apiKey')),
        apiSecret: texte(config.get('stockage.cloudinary.apiSecret')),
      },
    };
    this.push = {
      serviceAccountJson: texte(config.get('push.serviceAccountJson')),
      serviceAccountFile: texte(config.get('push.serviceAccountFile')),
      publicKey: texte(config.get('push.publicKey')),
    };
    this.swagger = booleen(config.get('swagger.enabled'), !this.isProduction);

    if (genere) {
      this.logger.warn(
        'JWT_SECRET non défini : clé temporaire générée (reconnexion nécessaire après chaque redémarrage).',
      );
    }
  }
}

@Global()
@Module({ providers: [AppConfig], exports: [AppConfig] })
export class AppConfigModule {}
