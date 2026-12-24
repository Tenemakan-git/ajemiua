import { Injectable, Logger } from '@nestjs/common';
import {
  App,
  cert,
  getApps,
  initializeApp,
  ServiceAccount,
} from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import { readFileSync } from 'fs';
import { AppConfig } from 'src/config/app-config.service';
import { PrismaService } from 'src/core/prisma/prisma.service';

export interface ResultatPush {
  success: number;
  failure: number;
  devices: number;
}

/** Notifications push Firebase Cloud Messaging vers tous les appareils enregistrés. */
@Injectable()
export class PushService {
  private readonly logger = new Logger('Push');
  private app: App | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
  ) {}

  get configure(): boolean {
    return !!(
      this.config.push.serviceAccountJson || this.config.push.serviceAccountFile
    );
  }

  private firebase(): App {
    if (this.app) return this.app;
    if (getApps().length) return (this.app = getApps()[0]);
    const { serviceAccountJson, serviceAccountFile } = this.config.push;
    const compte: ServiceAccount | null = serviceAccountJson
      ? (JSON.parse(serviceAccountJson) as ServiceAccount)
      : serviceAccountFile
        ? (JSON.parse(
            readFileSync(serviceAccountFile, 'utf8'),
          ) as ServiceAccount)
        : null;
    if (!compte)
      throw new Error(
        'Identifiants Firebase manquants (FIREBASE_SERVICE_ACCOUNT_JSON ou FIREBASE_SERVICE_ACCOUNT_FILE).',
      );
    this.app = initializeApp({ credential: cert(compte) });
    return this.app;
  }

  /** Envoie à tous les appareils actifs (ou à ceux des membres `destinataires`) ; les jetons refusés par Firebase sont supprimés. */
  async diffuser(
    titre: string,
    texte: string,
    url = '/',
    donnees: Record<string, string> = {},
    destinataires?: number[],
  ): Promise<ResultatPush> {
    const jetons = (
      await this.prisma.appareilPush.findMany({
        where: {
          isActive: true,
          ...(destinataires ? { utilisateurId: { in: destinataires } } : {}),
        },
        select: { token: true },
      })
    )
      .map((d) => d.token)
      .filter(Boolean);
    if (!jetons.length) return { success: 0, failure: 0, devices: 0 };
    const messagerie = getMessaging(this.firebase());
    const lien = url.startsWith('/') ? `${this.config.siteUrl}${url}` : url;

    let success = 0;
    let failure = 0;
    const invalides: string[] = [];
    // 500 jetons au plus par envoi groupé
    for (let i = 0; i < jetons.length; i += 500) {
      const lot = jetons.slice(i, i + 500);
      const reponse = await messagerie.sendEachForMulticast({
        tokens: lot,
        data: { url, title: titre, body: texte, ...donnees },
        android: { priority: 'high' },
        webpush: {
          headers: { Urgency: 'high', TTL: '86400' },
          fcmOptions: { link: lien },
        },
      });
      success += reponse.successCount;
      failure += reponse.failureCount;
      reponse.responses.forEach((r, idx) => {
        const code = r.error?.code ?? '';
        if (
          !r.success &&
          (code.endsWith('registration-token-not-registered') ||
            code.endsWith('invalid-argument'))
        ) {
          invalides.push(lot[idx]);
        }
      });
    }
    if (invalides.length)
      await this.prisma.appareilPush.deleteMany({
        where: { token: { in: invalides } },
      });
    return { success, failure, devices: jetons.length };
  }

  /** Après la création d'un contenu : envoi en arrière-plan, sans retarder la réponse HTTP. */
  notifierEnArrierePlan(
    titre: string,
    texte: string,
    url: string,
    donnees: Record<string, string>,
    destinataires?: number[],
  ) {
    if (!this.configure) return;
    setImmediate(() => {
      this.diffuser(titre, texte, url, donnees, destinataires).catch((e) =>
        this.logger.warn(`Échec de l'envoi push : ${(e as Error).message}`),
      );
    });
  }
}
