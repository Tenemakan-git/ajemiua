import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { PushService } from 'src/infrastructure/push/push.service';
import { ParametresService } from 'src/resources/parametres/parametres.service';
import { aujourdhui, naifVersUtc, versJour } from 'src/shared/utils/temps';
import { AnnoncesService } from './annonces.service';

const MINUTE = 60_000;

/**
 * Chaque minute : annonce des contenus programmés devenus visibles, rappel une heure avant un événement,
 * rappel du jour. La visibilité elle-même est calculée par l'API : elle ne dépend pas de ce passage.
 */
@Injectable()
export class PlanificateurService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger('Planificateur');
  private minuterie: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly push: PushService,
    private readonly parametres: ParametresService,
    private readonly annonces: AnnoncesService,
  ) {}

  onApplicationBootstrap() {
    void this.executer();
    this.minuterie = setInterval(() => void this.executer(), MINUTE);
    this.minuterie.unref();
  }

  onApplicationShutdown() {
    if (this.minuterie) clearInterval(this.minuterie);
  }

  async executer() {
    for (const tache of [
      () => this.annoncerProgrammes(),
      () => this.rappelerEvenements(),
      () => this.rappelDuJour(),
    ]) {
      try {
        await tache();
      } catch (e) {
        this.logger.warn(`Tâche impossible : ${(e as Error).message}`);
      }
    }
  }

  private async annoncerProgrammes() {
    const programmeLe = { lte: new Date() };
    const [actualites, evenements] = await Promise.all([
      this.prisma.actualite.findMany({
        where: {
          programmeLe,
          annonceFaite: false,
          statut: 'publie',
          archived: false,
        },
      }),
      this.prisma.evenement.findMany({
        where: { programmeLe, annonceFaite: false, statut: 'active' },
      }),
    ]);
    for (const a of actualites) await this.annonces.actualite(a);
    for (const e of evenements) await this.annonces.evenement(e);
  }

  /** Rappel aux membres inscrits, une fois, dans l'heure qui précède le début. */
  private async rappelerEvenements() {
    if (!(await this.parametres.lire()).rappelAvantEvenement) return;
    const maintenant = Date.now();
    const evenements = await this.prisma.evenement.findMany({
      where: {
        statut: 'active',
        rappelEnvoye: false,
        dateDebut: {
          gt: new Date(maintenant),
          lte: new Date(maintenant + 60 * MINUTE),
        },
      },
      include: { inscriptions: { select: { utilisateurId: true } } },
    });
    for (const e of evenements) {
      const { count } = await this.prisma.evenement.updateMany({
        where: { id: e.id, rappelEnvoye: false },
        data: { rappelEnvoye: true },
      });
      const inscrits = e.inscriptions
        .map((i) => i.utilisateurId)
        .filter((id): id is number => id !== null);
      if (!count || !inscrits.length) continue;
      const minutes = Math.max(
        1,
        Math.round((e.dateDebut!.getTime() - maintenant) / MINUTE),
      );
      const delai = minutes >= 55 ? 'une heure' : `${minutes} min`;
      const lieu = e.lieuNom ? ` · ${e.lieuNom}` : '';
      this.push.notifierEnArrierePlan(
        e.titre,
        `Ça commence dans ${delai}${lieu}.`,
        '/profil/evenements',
        { type: 'evenement', id: String(e.id) },
        inscrits,
      );
    }
  }

  /**
   * Un rappel par jour, dans l'heure qui suit l'heure choisie (pas d'envoi tardif après un redémarrage).
   * Le rappel daté du jour passe en premier, à son heure ; sinon, à tour de rôle parmi ceux sans date.
   */
  private async rappelDuJour() {
    const p = await this.parametres.lire();
    if (!p.rappelDuJour) return;
    const jour = aujourdhui();
    const date = versJour(jour);
    const programme = await this.prisma.rappelIslamique.findFirst({
      where: { datePrevue: date },
      orderBy: { id: 'asc' },
    });
    const heure = programme?.heureNotification || p.heureRappelDuJour;
    const prevu = naifVersUtc(`${jour}T${heure}`).getTime();
    const retard = Date.now() - prevu;
    if (retard < 0 || retard > 60 * MINUTE) return;
    const { count } = await this.prisma.parametres.updateMany({
      where: {
        id: 1,
        OR: [
          { dernierRappelDuJour: null },
          { dernierRappelDuJour: { lt: date } },
        ],
      },
      data: { dernierRappelDuJour: date },
    });
    if (!count) return;
    let r = programme;
    if (!r) {
      // Un rappel différent chaque jour, à tour de rôle parmi ceux sans date (tous s'il n'y en a pas)
      const sansDate = await this.prisma.rappelIslamique.count({
        where: { datePrevue: null },
      });
      const where = sansDate ? { datePrevue: null } : {};
      const total = sansDate || (await this.prisma.rappelIslamique.count());
      if (!total) return;
      [r] = await this.prisma.rappelIslamique.findMany({
        where,
        orderBy: { id: 'asc' },
        skip: Math.floor(date.getTime() / (24 * 60 * MINUTE)) % total,
        take: 1,
      });
    }
    const texte = r?.traduction || r?.contenuArabe;
    if (!r || !texte) return;
    this.push.notifierEnArrierePlan(
      'Rappel du jour',
      texte.length > 180 ? `${texte.slice(0, 177)}…` : texte,
      '/',
      { type: 'rappel', id: String(r.id) },
    );
  }
}
