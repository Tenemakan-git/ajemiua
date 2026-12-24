import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PermissionCodes } from 'src/shared/constants/permission-codes';
import {
  Permissions,
  Public,
} from 'src/shared/decorators/route-access.decorator';
import { ActionJournal } from 'src/shared/decorators/journal.decorator';
import { ModifierParametresDto } from './dto/parametres.dto';
import { ParametresService } from './parametres.service';

const { settings } = PermissionCodes;

@ApiTags('Paramètres')
@Controller('api/parametres')
export class ParametresController {
  constructor(private readonly service: ParametresService) {}

  /** Coordonnées de l'association et ouverture des adhésions (site public). */
  @Public()
  @Get('publics')
  publics() {
    return this.service.publics();
  }

  @ApiBearerAuth()
  @Permissions(settings.read)
  @Get()
  detail() {
    return this.service.detail();
  }

  @ApiBearerAuth()
  @Permissions(settings.update)
  @Patch()
  modifier(@Body() dto: ModifierParametresDto) {
    return this.service.modifier(dto);
  }

  @ApiBearerAuth()
  @Permissions(settings.update)
  @Put()
  remplacer(@Body() dto: ModifierParametresDto) {
    return this.service.modifier(dto);
  }

  /** Ferme toutes les sessions ouvertes (chacun devra se reconnecter). */
  @ApiBearerAuth()
  @Permissions(settings.update)
  @ActionJournal('deconnecter')
  @Post('deconnecter-tous')
  @HttpCode(200)
  deconnecterTous() {
    return this.service.deconnecterTout();
  }
}
