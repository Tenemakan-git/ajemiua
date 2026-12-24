import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/core/prisma/prisma.service';
import type { Actualite, Evenement } from 'src/generated/prisma/client';
import { PushService } from 'src/infrastructure/push/push.service';
import { ParametresService } from 'src/resources/parametres/parametres.service';

/**
 * Notifications de publication. `annonceFaite` est posé avant l'envoi, dans la même requête que le contrôle :
 * un contenu n'est annoncé qu'une fois, même si deux passages se croisent.
 */
@Injectable()
export class AnnoncesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly push: PushService,
    private readonly parametres: ParametresService,
  ) {}

  async actualite(a: Pick<Actualite, 'id' | 'titre'>) {
    const { count } = await this.prisma.actualite.updateMany({
      where: { id: a.id, annonceFaite: false },
      data: { annonceFaite: true },
    });
    if (!count || !(await this.parametres.lire()).notifActualite) return;
    await this.envoyerActualite(a);
  }

  /** Nouvel envoi demandé par le bureau : part même si l'actualité a déjà été annoncée. */
  async envoyerActualite(a: Pick<Actualite, 'id' | 'titre'>) {
    await this.prisma.actualite.update({
      where: { id: a.id },
      data: { annonceFaite: true, notifieeLe: new Date() },
    });
    this.push.notifierEnArrierePlan(
      'Nouvelle actualité',
      a.titre || 'Une nouvelle actualité est disponible.',
      '/actualites',
      { type: 'actualite', id: String(a.id) },
    );
  }

  async evenement(e: Pick<Evenement, 'id' | 'titre'>) {
    const { count } = await this.prisma.evenement.updateMany({
      where: { id: e.id, annonceFaite: false },
      data: { annonceFaite: true },
    });
    if (!count || !(await this.parametres.lire()).notifEvenement) return;
    this.push.notifierEnArrierePlan(
      'Nouvel événement',
      e.titre || 'Un nouvel événement est disponible.',
      `/evenements#evt-${e.id}`,
      { type: 'evenement', id: String(e.id) },
    );
  }
}
