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
import { ActualitesService } from './actualites.service';
import { CreerActualiteDto, ModifierActualiteDto } from './dto/actualite.dto';

const { news } = PermissionCodes;

@ApiTags('Actualités')
@Controller('api/actualites')
export class ActualitesController {
  constructor(private readonly actualites: ActualitesService) {}

  @Public()
  @Get()
  lister(@CurrentUser() user: AuthenticatedUser | null) {
    return this.actualites.lister(user);
  }

  @Public()
  @Get(':id')
  detail(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser | null,
  ) {
    return this.actualites.detail(toId(id), user);
  }

  @ApiBearerAuth()
  @Permissions(news.create)
  @Post()
  @FormulaireMultipart({ fichiersRequis: ['media'] })
  creer(
    @Body() dto: CreerActualiteDto,
    @UploadedFiles() fichiers: FichierEnvoye[],
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.actualites.creer(
      dto,
      new Fichiers(fichiers),
      user.utilisateur.id,
    );
  }

  @ApiBearerAuth()
  @Permissions(news.update)
  @Put(':id')
  @FormulaireMultipart()
  remplacer(
    @Param('id') id: string,
    @Body() dto: CreerActualiteDto,
    @UploadedFiles() fichiers: FichierEnvoye[],
  ) {
    return this.actualites.modifier(toId(id), dto, new Fichiers(fichiers));
  }

  @ApiBearerAuth()
  @Permissions(news.update)
  @Patch(':id')
  @FormulaireMultipart()
  modifier(
    @Param('id') id: string,
    @Body() dto: ModifierActualiteDto,
    @UploadedFiles() fichiers: FichierEnvoye[],
  ) {
    return this.actualites.modifier(toId(id), dto, new Fichiers(fichiers));
  }

  @ApiBearerAuth()
  @Permissions(news.update)
  @Post(':id/notifier')
  @HttpCode(200)
  notifier(@Param('id') id: string) {
    return this.actualites.notifier(toId(id));
  }

  @ApiBearerAuth()
  @Permissions(news.delete)
  @Delete(':id')
  @HttpCode(204)
  async supprimer(@Param('id') id: string) {
    await this.actualites.supprimer(toId(id));
  }
}
