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
import { CreerMediaDto, ModifierMediaDto } from './dto/media.dto';
import { GalerieService } from './galerie.service';

const { galerie } = PermissionCodes;

@ApiTags('Galerie')
@Controller('api/galerie')
export class GalerieController {
  constructor(private readonly service: GalerieService) {}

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

  @ApiBearerAuth()
  @Permissions(galerie.create)
  @Post()
  @FormulaireMultipart()
  creer(
    @Body() dto: CreerMediaDto,
    @UploadedFiles() fichiers: FichierEnvoye[],
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.creer(dto, new Fichiers(fichiers), user.utilisateur.id);
  }

  @ApiBearerAuth()
  @Permissions(galerie.update)
  @Put(':id')
  @FormulaireMultipart()
  remplacer(
    @Param('id') id: string,
    @Body() dto: CreerMediaDto,
    @UploadedFiles() fichiers: FichierEnvoye[],
  ) {
    return this.service.modifier(toId(id), dto, new Fichiers(fichiers));
  }

  @ApiBearerAuth()
  @Permissions(galerie.update)
  @Patch(':id')
  @FormulaireMultipart()
  modifier(
    @Param('id') id: string,
    @Body() dto: ModifierMediaDto,
    @UploadedFiles() fichiers: FichierEnvoye[],
  ) {
    return this.service.modifier(toId(id), dto, new Fichiers(fichiers));
  }

  @ApiBearerAuth()
  @Permissions(galerie.delete)
  @Delete(':id')
  @HttpCode(204)
  async supprimer(@Param('id') id: string) {
    await this.service.supprimer(toId(id));
  }
}
