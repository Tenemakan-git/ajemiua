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
  UploadedFiles,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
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
import { toId } from 'src/shared/utils/id';
import { CreerRessourceDto, ModifierRessourceDto } from './dto/ressource.dto';
import { RessourcesService } from './ressources.service';

const { resources } = PermissionCodes;

@ApiTags('Bibliothèque')
@Controller('api/ressourceislamique')
export class RessourcesController {
  constructor(private readonly service: RessourcesService) {}

  @Public()
  @Get()
  lister(@CurrentUser() user: AuthenticatedUser | null) {
    return this.service.lister(user);
  }

  @Public()
  @Get(':id')
  detail(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser | null,
  ) {
    return this.service.detail(toId(id), user);
  }

  /** Compte une ouverture ou un téléchargement depuis le site. */
  @Public()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Post(':id/telechargement')
  @HttpCode(200)
  telechargement(@Param('id') id: string) {
    return this.service.compterTelechargement(toId(id));
  }

  @ApiBearerAuth()
  @Permissions(resources.create)
  @Post()
  @FormulaireMultipart()
  creer(
    @Body() dto: CreerRessourceDto,
    @UploadedFiles() fichiers: FichierEnvoye[],
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.creer(dto, new Fichiers(fichiers), user.utilisateur.id);
  }

  @ApiBearerAuth()
  @Permissions(resources.update)
  @Put(':id')
  @FormulaireMultipart()
  remplacer(
    @Param('id') id: string,
    @Body() dto: CreerRessourceDto,
    @UploadedFiles() fichiers: FichierEnvoye[],
  ) {
    return this.service.modifier(toId(id), dto, new Fichiers(fichiers));
  }

  @ApiBearerAuth()
  @Permissions(resources.update)
  @Patch(':id')
  @FormulaireMultipart()
  modifier(
    @Param('id') id: string,
    @Body() dto: ModifierRessourceDto,
    @UploadedFiles() fichiers: FichierEnvoye[],
  ) {
    return this.service.modifier(toId(id), dto, new Fichiers(fichiers));
  }

  @ApiBearerAuth()
  @Permissions(resources.delete)
  @Delete(':id')
  @HttpCode(204)
  async supprimer(@Param('id') id: string) {
    await this.service.supprimer(toId(id));
  }
}
