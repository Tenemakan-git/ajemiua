import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticatedUser } from 'src/auth/types/authenticated-user';
import { PermissionCodes } from 'src/shared/constants/permission-codes';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import { ActionJournal } from 'src/shared/decorators/journal.decorator';
import {
  Permissions,
  Public,
} from 'src/shared/decorators/route-access.decorator';
import { toId } from 'src/shared/utils/id';
import { AdhesionsService } from './adhesions.service';
import { CreerDemandeDto, RefuserDemandeDto } from './dto/adhesion.dto';

const { members } = PermissionCodes;

@ApiTags("Demandes d'adhésion")
@Controller('api/adhesions')
export class AdhesionsController {
  constructor(private readonly service: AdhesionsService) {}

  /** Formulaire public « Devenir membre ». */
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post()
  envoyer(@Body() dto: CreerDemandeDto) {
    return this.service.envoyer(dto);
  }

  @ApiBearerAuth()
  @Permissions(members.read)
  @ApiQuery({
    name: 'statut',
    required: false,
    enum: ['en_attente', 'validee', 'refusee'],
  })
  @Get()
  lister(@Query('statut') statut?: string) {
    return this.service.lister(statut);
  }

  /** Crée le compte et renvoie les identifiants à transmettre. */
  @ApiBearerAuth()
  @Permissions(members.create)
  @ActionJournal('valider')
  @Post(':id/valider')
  @HttpCode(200)
  valider(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.service.valider(toId(id), user.utilisateur.id);
  }

  @ApiBearerAuth()
  @Permissions(members.create)
  @ActionJournal('refuser')
  @Post(':id/refuser')
  @HttpCode(200)
  refuser(
    @Param('id') id: string,
    @Body() dto: RefuserDemandeDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.refuser(
      toId(id),
      dto.motif ?? null,
      user.utilisateur.id,
    );
  }
}
