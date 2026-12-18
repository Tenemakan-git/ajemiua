import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/core/prisma/prisma.service';
import type { RappelIslamique } from 'src/generated/prisma/client';
import { PushService } from 'src/infrastructure/push/push.service';
import { introuvable } from 'src/shared/errors';
import { num, numOuNull } from 'src/shared/utils/id';
import { iso } from 'src/shared/utils/temps';
import { CreerRappelDto, ModifierRappelDto } from './dto/rappel.dto';

const versApi = (r: RappelIslamique) => ({
  id: num(r.id),
  contenu_arabe: r.contenuArabe,
  traduction: r.traduction,
  type: r.type,
  rapporter_par: r.rapporterPar,
  source: r.source,
  user: numOuNull(r.utilisateurId),
  created_at: iso(r.createdAt),
  updated_at: iso(r.updatedAt),
});

const versDonnees = (dto: ModifierRappelDto) => ({
  contenuArabe: dto.contenu_arabe,
  traduction: dto.traduction,
  type: dto.type,
  rapporterPar: dto.rapporter_par,
  source: dto.source,
});

/** Rappels du jour (versets, hadiths, invocations). */
@Injectable()
export class RappelsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly push: PushService,
  ) {}

  private async trouver(id: number) {
    const r = await this.prisma.rappelIslamique.findUnique({ where: { id } });
    if (!r) throw introuvable();
    return r;
  }

  async lister() {
    return (
      await this.prisma.rappelIslamique.findMany({ orderBy: { id: 'asc' } })
    ).map(versApi);
  }

  async detail(id: number) {
    return versApi(await this.trouver(id));
  }

  async creer(dto: CreerRappelDto, auteurId: number) {
    const r = await this.prisma.rappelIslamique.create({
      data: { ...versDonnees(dto), type: dto.type, utilisateurId: auteurId },
    });
    this.push.notifierEnArrierePlan(
      'Nouveau rappel',
      'Un nouveau rappel a été publié.',
      '/',
      { type: 'rappel', id: String(r.id) },
    );
    return versApi(r);
  }

  async modifier(id: number, dto: ModifierRappelDto) {
    await this.trouver(id);
    return versApi(
      await this.prisma.rappelIslamique.update({
        where: { id },
        data: versDonnees(dto),
      }),
    );
  }

  async supprimer(id: number) {
    await this.trouver(id);
    await this.prisma.rappelIslamique.delete({ where: { id } });
  }
}
