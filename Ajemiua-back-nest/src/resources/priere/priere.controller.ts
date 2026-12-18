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
  UseInterceptors,
} from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from 'src/auth/types/authenticated-user';
import { PermissionCodes } from 'src/shared/constants/permission-codes';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import {
  Permissions,
  Public,
} from 'src/shared/decorators/route-access.decorator';
import { toId } from 'src/shared/utils/id';
import {
  CreerEspaceDto,
  CreerHorairesDto,
  ModifierEspaceDto,
  ModifierHorairesDto,
} from './dto/priere.dto';
import { PriereService } from './priere.service';

const { prayerTimes, prayerSpaces } = PermissionCodes;

@ApiTags('Horaires de prière')
@Controller('api/prayer-times')
@UseInterceptors(AnyFilesInterceptor())
export class HorairesController {
  constructor(private readonly priere: PriereService) {}

  @Public()
  @Get()
  lister(@CurrentUser() user: AuthenticatedUser | null) {
    return this.priere.listerHoraires(user);
  }

  /** Horaires actifs les plus récents (utilisés par l'adhan du site). */
  @Public()
  @Get('current')
  actuels() {
    return this.priere.horairesActuels();
  }

  @Public()
  @Get(':id')
  detail(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser | null,
  ) {
    return this.priere.detailHoraires(toId(id), user);
  }

  @ApiBearerAuth()
  @Permissions(prayerTimes.create)
  @Post()
  creer(@Body() dto: CreerHorairesDto) {
    return this.priere.enregistrerHoraires(null, dto);
  }

  @ApiBearerAuth()
  @Permissions(prayerTimes.update)
  @Put(':id')
  remplacer(@Param('id') id: string, @Body() dto: CreerHorairesDto) {
    return this.priere.enregistrerHoraires(toId(id), dto);
  }

  @ApiBearerAuth()
  @Permissions(prayerTimes.update)
  @Patch(':id')
  modifier(@Param('id') id: string, @Body() dto: ModifierHorairesDto) {
    return this.priere.enregistrerHoraires(toId(id), dto);
  }

  @ApiBearerAuth()
  @Permissions(prayerTimes.delete)
  @Delete(':id')
  @HttpCode(204)
  async supprimer(@Param('id') id: string) {
    await this.priere.supprimerHoraires(toId(id));
  }
}

@ApiTags('Espaces de prière')
@Controller('api/prayer-spaces')
@UseInterceptors(AnyFilesInterceptor())
export class EspacesController {
  constructor(private readonly priere: PriereService) {}

  @Public()
  @Get()
  lister(@CurrentUser() user: AuthenticatedUser | null) {
    return this.priere.listerEspaces(user);
  }

  @Public()
  @Get(':id')
  detail(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser | null,
  ) {
    return this.priere.detailEspace(toId(id), user);
  }

  @ApiBearerAuth()
  @Permissions(prayerSpaces.create)
  @Post()
  creer(@Body() dto: CreerEspaceDto, @CurrentUser() user: AuthenticatedUser) {
    return this.priere.enregistrerEspace(null, dto, user.utilisateur.id);
  }

  @ApiBearerAuth()
  @Permissions(prayerSpaces.update)
  @Put(':id')
  remplacer(@Param('id') id: string, @Body() dto: CreerEspaceDto) {
    return this.priere.enregistrerEspace(toId(id), dto);
  }

  @ApiBearerAuth()
  @Permissions(prayerSpaces.update)
  @Patch(':id')
  modifier(@Param('id') id: string, @Body() dto: ModifierEspaceDto) {
    return this.priere.enregistrerEspace(toId(id), dto);
  }

  @ApiBearerAuth()
  @Permissions(prayerSpaces.delete)
  @Delete(':id')
  @HttpCode(204)
  async supprimer(@Param('id') id: string) {
    await this.priere.supprimerEspace(toId(id));
  }
}
