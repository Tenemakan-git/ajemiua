import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/core/prisma/prisma.service';
import type { Archive } from 'src/generated/prisma/client';
import { introuvable } from 'src/shared/errors';
import { num, numOuNull } from 'src/shared/utils/id';
import { iso } from 'src/shared/utils/temps';
import { CreerArchiveDto, ModifierArchiveDto } from './dto/archive.dto';

const versApi = (a: Archive) => ({
  id: num(a.id),
  titre: a.titre,
  contenu: a.contenu,
  type: a.type,
  user: numOuNull(a.utilisateurId),
  created_at: iso(a.createdAt),
  updated_at: iso(a.updatedAt),
});

@Injectable()
export class ArchivesService {
  constructor(private readonly prisma: PrismaService) {}

  private async trouver(id: number) {
    const a = await this.prisma.archive.findUnique({ where: { id } });
    if (!a) throw introuvable();
    return a;
  }

  async lister() {
    return (
      await this.prisma.archive.findMany({ orderBy: { id: 'desc' } })
    ).map(versApi);
  }

  async detail(id: number) {
    return versApi(await this.trouver(id));
  }

  async creer(dto: CreerArchiveDto, auteurId: number) {
    return versApi(
      await this.prisma.archive.create({
        data: { ...dto, utilisateurId: auteurId },
      }),
    );
  }

  async modifier(id: number, dto: ModifierArchiveDto) {
    await this.trouver(id);
    return versApi(
      await this.prisma.archive.update({ where: { id }, data: dto }),
    );
  }

  async supprimer(id: number) {
    await this.trouver(id);
    await this.prisma.archive.delete({ where: { id } });
  }
}
