import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { PrismaService } from 'src/core/prisma/prisma.service';
import {
  actualiteExpiree,
  evenementTermine,
} from 'src/resources/commun/etat-contenu';

/**
 * Archivage automatique toutes les 10 minutes : actualités dont la durée est dépassée, événements terminés.
 * Les réponses de l'API calculent de toute façon l'état réel : rien n'est affiché en retard entre deux passages.
 */
@Injectable()
export class ArchivageService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger('Archivage');
  private minuterie: NodeJS.Timeout | null = null;

  constructor(private readonly prisma: PrismaService) {}

  onApplicationBootstrap() {
    void this.executer();
    this.minuterie = setInterval(() => void this.executer(), 10 * 60 * 1000);
    this.minuterie.unref();
  }

  onApplicationShutdown() {
    if (this.minuterie) clearInterval(this.minuterie);
  }

  async executer() {
    try {
      const actualites = await this.prisma.actualite.findMany({
        where: { archived: false, duree: { not: 'jamais' } },
        select: { id: true, duree: true, createdAt: true, programmeLe: true },
      });
      const idsActualites = actualites
        .filter((a) => actualiteExpiree(a))
        .map((a) => a.id);
      if (idsActualites.length)
        await this.prisma.actualite.updateMany({
          where: { id: { in: idsActualites } },
          data: { archived: true },
        });

      const evenements = await this.prisma.evenement.findMany({
        where: { statut: 'active' },
        select: { id: true, date: true, dateDebut: true, dateFin: true },
      });
      const idsEvenements = evenements
        .filter((e) => evenementTermine(e))
        .map((e) => e.id);
      if (idsEvenements.length)
        await this.prisma.evenement.updateMany({
          where: { id: { in: idsEvenements } },
          data: { statut: 'archive' },
        });

      if (idsActualites.length || idsEvenements.length) {
        this.logger.log(
          `Archivés : ${idsActualites.length} actualité(s), ${idsEvenements.length} événement(s)`,
        );
      }
    } catch (e) {
      this.logger.warn(`Archivage impossible : ${(e as Error).message}`);
    }
  }
}
