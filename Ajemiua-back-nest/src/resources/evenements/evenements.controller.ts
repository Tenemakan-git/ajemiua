import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedUser } from 'src/auth/types/authenticated-user';
import { Fichiers, FichierEnvoye } from 'src/infrastructure/storage/fichiers';
import { FormulaireMultipart } from 'src/resources/commun/formulaire-multipart';
import { PermissionCodes } from 'src/shared/constants/permission-codes';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import {
  Permissions,
  Public,
} from 'src/shared/decorators/route-access.decorator';
import { ActionJournal } from 'src/shared/decorators/journal.decorator';
import { toId } from 'src/shared/utils/id';
import {
  CreerEvenementDto,
  CreerInscriptionDto,
  ModifierEvenementDto,
  ModifierInscriptionDto,
  PointerDto,
  PresenceDto,
} from './dto/evenement.dto';
import { EvenementsService } from './evenements.service';
import { InscriptionsService } from './inscriptions.service';

const { events } = PermissionCodes;

@ApiTags('Événements')
@Controller('api/evenements')
export class EvenementsController {
  constructor(private readonly evenements: EvenementsService) {}

  @Public()
  @Get()
  lister(@CurrentUser() user: AuthenticatedUser | null) {
    return this.evenements.lister(user);
  }

  @Public()
  @Get(':id')
  detail(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser | null,
  ) {
    return this.evenements.detail(toId(id), user);
  }

  @ApiBearerAuth()
  @Permissions(events.create)
  @Post()
  @FormulaireMultipart()
  creer(
    @Body() dto: CreerEvenementDto,
    @UploadedFiles() fichiers: FichierEnvoye[],
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.evenements.creer(
      dto,
      new Fichiers(fichiers),
      user.utilisateur.id,
    );
  }

  @ApiBearerAuth()
  @Permissions(events.update)
  @Put(':id')
  @FormulaireMultipart()
  remplacer(
    @Param('id') id: string,
    @Body() dto: CreerEvenementDto,
    @UploadedFiles() fichiers: FichierEnvoye[],
  ) {
    return this.evenements.modifier(toId(id), dto, new Fichiers(fichiers));
  }

  @ApiBearerAuth()
  @Permissions(events.update)
  @Patch(':id')
  @FormulaireMultipart()
  modifier(
    @Param('id') id: string,
    @Body() dto: ModifierEvenementDto,
    @UploadedFiles() fichiers: FichierEnvoye[],
  ) {
    return this.evenements.modifier(toId(id), dto, new Fichiers(fichiers));
  }

  @ApiBearerAuth()
  @Permissions(events.delete)
  @Delete(':id')
  @HttpCode(204)
  async supprimer(@Param('id') id: string) {
    await this.evenements.supprimer(toId(id));
  }
}

@ApiTags('Inscriptions aux événements')
@Controller('api/inscriptions-evenement')
@UseInterceptors(AnyFilesInterceptor())
export class InscriptionsController {
  constructor(private readonly inscriptions: InscriptionsService) {}

  @ApiBearerAuth()
  @Permissions(events.read)
  @ApiQuery({ name: 'evenement', required: false })
  @Get()
  lister(@Query('evenement') evenement?: string) {
    return this.inscriptions.lister(evenement);
  }

  /** « Mes inscriptions » du membre connecté. */
  @ApiBearerAuth()
  @Get('mine')
  miennes(@CurrentUser() user: AuthenticatedUser) {
    return this.inscriptions.miennes(user);
  }

  @ApiBearerAuth()
  @Permissions(events.read)
  @Get(':id')
  detail(@Param('id') id: string) {
    return this.inscriptions.detail(toId(id));
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post()
  inscrire(
    @Body() dto: CreerInscriptionDto,
    @CurrentUser() user: AuthenticatedUser | null,
  ) {
    return this.inscriptions.inscrire(dto, user);
  }

  /** Pointage à l'entrée : code du billet (QR). */
  @ApiBearerAuth()
  @Permissions(events.update)
  @ActionJournal('pointer')
  @Post('pointer')
  @HttpCode(200)
  pointer(@Body() dto: PointerDto, @CurrentUser() user: AuthenticatedUser) {
    return this.inscriptions.pointer(dto, user.utilisateur.id);
  }

  /** Présent, absent ou pas encore pointé (null). */
  @ApiBearerAuth()
  @Permissions(events.update)
  @ActionJournal('pointer')
  @Patch(':id/presence')
  marquer(
    @Param('id') id: string,
    @Body() dto: PresenceDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.inscriptions.marquer(
      toId(id),
      dto.presence,
      user.utilisateur.id,
    );
  }

  @ApiBearerAuth()
  @Permissions(events.update)
  @Put(':id')
  remplacer(@Param('id') id: string, @Body() dto: CreerInscriptionDto) {
    return this.inscriptions.modifier(toId(id), dto);
  }

  @ApiBearerAuth()
  @Permissions(events.update)
  @Patch(':id')
  modifier(@Param('id') id: string, @Body() dto: ModifierInscriptionDto) {
    return this.inscriptions.modifier(toId(id), dto);
  }

  @ApiBearerAuth()
  @Permissions(events.delete)
  @Delete(':id')
  @HttpCode(204)
  async supprimer(@Param('id') id: string) {
    await this.inscriptions.supprimer(toId(id));
  }
}
