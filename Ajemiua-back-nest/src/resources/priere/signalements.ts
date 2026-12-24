import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Injectable,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiProperty,
  ApiPropertyOptional,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PrismaService } from 'src/core/prisma/prisma.service';
import type { SignalementEspace } from 'src/generated/prisma/client';
import { PermissionCodes } from 'src/shared/constants/permission-codes';
import {
  Permissions,
  Public,
} from 'src/shared/decorators/route-access.decorator';
import { introuvable } from 'src/shared/errors';
import { num, toId } from 'src/shared/utils/id';
import { iso } from 'src/shared/utils/temps';
import { Choix, Texte } from 'src/shared/validation/regles';

const { prayerSpaces } = PermissionCodes;

export class CreerSignalementDto {
  @ApiProperty({ maxLength: 150, example: 'Salle de prière du bâtiment C' })
  @Texte({ requis: true, max: 150 })
  nom: string;

  @ApiPropertyOptional({ maxLength: 150 })
  @Texte({ max: 150, nullable: true, vide: true })
  campus?: string | null;

  @ApiProperty({
    maxLength: 255,
    example: 'Rez-de-chaussée, à côté de la cafétéria',
  })
  @Texte({ requis: true, max: 255 })
  lieu: string;

  @ApiPropertyOptional()
  @Texte({ max: 1000, nullable: true, vide: true })
  details?: string | null;

  @ApiPropertyOptional({
    description: 'Téléphone ou e-mail, pour que le bureau rappelle',
  })
  @Texte({ max: 120, nullable: true, vide: true })
  contact?: string | null;
}

export class ModifierSignalementDto {
  @ApiProperty({ enum: ['nouveau', 'traite'] })
  @Choix(['nouveau', 'traite'], { requis: true })
  statut: string;
}

const versApi = (s: SignalementEspace) => ({
  id: num(s.id),
  nom: s.nom,
  campus: s.campus,
  lieu: s.lieu,
  details: s.details,
  contact: s.contact,
  statut: s.statut,
  created_at: iso(s.createdAt),
});

/** Lieux de prière signalés depuis le site, à vérifier par le bureau avant de les publier. */
@Injectable()
export class SignalementsService {
  constructor(private readonly prisma: PrismaService) {}

  async envoyer(dto: CreerSignalementDto) {
    const s = await this.prisma.signalementEspace.create({
      data: {
        nom: dto.nom,
        campus: dto.campus || null,
        lieu: dto.lieu,
        details: dto.details || null,
        contact: dto.contact || null,
      },
    });
    return { id: num(s.id), detail: 'Merci : le bureau va vérifier ce lieu.' };
  }

  async lister() {
    return (
      await this.prisma.signalementEspace.findMany({
        orderBy: [{ statut: 'asc' }, { createdAt: 'desc' }],
      })
    ).map(versApi);
  }

  private async trouver(id: number) {
    const s = await this.prisma.signalementEspace.findUnique({ where: { id } });
    if (!s) throw introuvable();
    return s;
  }

  async modifier(id: number, dto: ModifierSignalementDto) {
    await this.trouver(id);
    return versApi(
      await this.prisma.signalementEspace.update({
        where: { id },
        data: { statut: dto.statut },
      }),
    );
  }

  async supprimer(id: number) {
    await this.trouver(id);
    await this.prisma.signalementEspace.delete({ where: { id } });
  }
}

@ApiTags('Espaces de prière')
@Controller('api/signalements-espaces')
export class SignalementsController {
  constructor(private readonly service: SignalementsService) {}

  /** Formulaire public « Signaler un espace ». */
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post()
  envoyer(@Body() dto: CreerSignalementDto) {
    return this.service.envoyer(dto);
  }

  @ApiBearerAuth()
  @Permissions(prayerSpaces.create)
  @Get()
  lister() {
    return this.service.lister();
  }

  @ApiBearerAuth()
  @Permissions(prayerSpaces.create)
  @Patch(':id')
  modifier(@Param('id') id: string, @Body() dto: ModifierSignalementDto) {
    return this.service.modifier(toId(id), dto);
  }

  @ApiBearerAuth()
  @Permissions(prayerSpaces.delete)
  @Delete(':id')
  @HttpCode(204)
  async supprimer(@Param('id') id: string) {
    await this.service.supprimer(toId(id));
  }
}
