import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/core/prisma/prisma.service';
import type { Prisma } from 'src/generated/prisma/client';
import { nomAffiche } from 'src/resources/commun/etat-contenu';
import { iso } from 'src/shared/utils/temps';

const PAR_PAGE = 30;

/** Journal d'activité du bureau : écrit par JournalInterceptor, lu par l'écran « Journal ». */
@Injectable()
export class JournalService {
  private readonly logger = new Logger('Journal');

  constructor(private readonly prisma: PrismaService) {}

  /** Une erreur d'écriture ne doit jamais faire échouer l'action déjà faite. */
  async ecrire(ligne: Prisma.JournalActiviteUncheckedCreateInput) {
    try {
      await this.prisma.journalActivite.create({
        data: {
          ...ligne,
          libelle: ligne.libelle?.slice(0, 200) || null,
          chemin: ligne.chemin.slice(0, 200),
        },
      });
    } catch (e) {
      this.logger.warn(`Écriture impossible : ${(e as Error).message}`);
    }
  }

  /** Nom d'un élément avant sa suppression (il n'existera plus après). */
  async libelleDe(chemin: string, id: number): Promise<string | null> {
    const p = this.prisma;
    const where = { id };
    const titre = { where, select: { titre: true } };
    const lecteurs: [string, () => Promise<string | null | undefined>][] = [
      [
        '/api/actualites',
        async () => (await p.actualite.findUnique(titre))?.titre,
      ],
      [
        '/api/evenements',
        async () => (await p.evenement.findUnique(titre))?.titre,
      ],
      ['/api/archives', async () => (await p.archive.findUnique(titre))?.titre],
      [
        '/api/galerie',
        async () => (await p.galerieMedia.findUnique(titre))?.titre,
      ],
      [
        '/api/ressourceislamique',
        async () => (await p.ressourceIslamique.findUnique(titre))?.titre,
      ],
      [
        '/api/rappel-islamique',
        async () => (await p.rappelIslamique.findUnique({ where }))?.type,
      ],
      [
        '/api/prayer-spaces',
        async () => (await p.espacePriere.findUnique({ where }))?.name,
      ],
      ['/api/roles', async () => (await p.role.findUnique({ where }))?.type],
      [
        '/api/inscriptions-evenement',
        async () => {
          const i = await p.inscriptionEvenement.findUnique({
            where,
            include: { utilisateur: true },
          });
          return i?.nomComplet || nomAffiche(i?.utilisateur);
        },
      ],
      [
        '/auth/admin/users',
        async () => nomAffiche(await p.utilisateur.findUnique({ where })),
      ],
    ];
    const lecteur = lecteurs.find(([base]) => chemin.startsWith(base));
    try {
      return (await lecteur?.[1]()) ?? null;
    } catch {
      return null;
    }
  }

  async lister(filtres: { page?: string; module?: string }) {
    const page = Math.min(
      100_000,
      Math.max(1, Math.trunc(Number(filtres.page)) || 1),
    );
    const where = filtres.module ? { module: filtres.module } : {};
    const [total, lignes] = await Promise.all([
      this.prisma.journalActivite.count({ where }),
      this.prisma.journalActivite.findMany({
        where,
        orderBy: { id: 'desc' },
        skip: (page - 1) * PAR_PAGE,
        take: PAR_PAGE,
        include: { utilisateur: true },
      }),
    ]);
    return {
      total,
      page,
      pages: Math.max(1, Math.ceil(total / PAR_PAGE)),
      resultats: lignes.map((l) => ({
        id: l.id,
        acteur: l.utilisateur ? nomAffiche(l.utilisateur) : 'Compte supprimé',
        acteur_id: l.utilisateurId,
        action: l.action,
        module: l.module,
        cible_id: l.cibleId,
        libelle: l.libelle,
        created_at: iso(l.createdAt),
      })),
    };
  }
}
