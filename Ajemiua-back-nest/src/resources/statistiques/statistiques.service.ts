import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { statutEffectif } from 'src/resources/commun/etat-contenu';

@Injectable()
export class StatistiquesService {
  constructor(private readonly prisma: PrismaService) {}

  /** `{members_active, events, resources, engagement_pct}` ; engagement = inscrits des 30 derniers jours / membres actifs. */
  async tableauDeBord() {
    const depuis = new Date(Date.now() - 30 * 24 * 3600e3);
    const [membresActifs, evenements, ressources, recentes] = await Promise.all(
      [
        this.prisma.utilisateur.count({ where: { isMember: true } }),
        this.prisma.evenement.findMany({
          where: { statut: { not: 'archive' } },
          select: { statut: true, date: true, dateDebut: true, dateFin: true },
        }),
        this.prisma.ressourceIslamique.count({
          where: { statut: { not: 'archive' } },
        }),
        this.prisma.inscriptionEvenement.findMany({
          where: { createdAt: { gte: depuis } },
          select: { utilisateurId: true, email: true },
        }),
      ],
    );
    const engages = new Set(
      recentes.map((i) => `${i.utilisateurId ?? ''}|${i.email ?? ''}`),
    ).size;
    return {
      members_active: membresActifs,
      events: evenements.filter((e) => statutEffectif(e) !== 'archive').length,
      resources: ressources,
      engagement_pct:
        membresActifs > 0 ? Math.round((engages / membresActifs) * 100) : 0,
    };
  }
}
