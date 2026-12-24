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
import { CreerRappelDto, ModifierRappelDto } from './dto/rappel.dto';
import { RappelsService } from './rappels.service';

const { reminders } = PermissionCodes;

@ApiTags('Rappels islamiques')
@Controller('api/rappel-islamique')
@UseInterceptors(AnyFilesInterceptor())
export class RappelsController {
  constructor(private readonly rappels: RappelsService) {}

  @Public()
  @Get()
  lister() {
    return this.rappels.lister();
  }

  @Public()
  @Get(':id')
  detail(@Param('id') id: string) {
    return this.rappels.detail(toId(id));
  }

  @ApiBearerAuth()
  @Permissions(reminders.create)
  @Post()
  creer(@Body() dto: CreerRappelDto, @CurrentUser() user: AuthenticatedUser) {
    return this.rappels.creer(dto, user.utilisateur.id);
  }

  @ApiBearerAuth()
  @Permissions(reminders.update)
  @Put(':id')
  remplacer(@Param('id') id: string, @Body() dto: CreerRappelDto) {
    return this.rappels.modifier(toId(id), dto);
  }

  @ApiBearerAuth()
  @Permissions(reminders.update)
  @Patch(':id')
  modifier(@Param('id') id: string, @Body() dto: ModifierRappelDto) {
    return this.rappels.modifier(toId(id), dto);
  }

  @ApiBearerAuth()
  @Permissions(reminders.delete)
  @Delete(':id')
  @HttpCode(204)
  async supprimer(@Param('id') id: string) {
    await this.rappels.supprimer(toId(id));
  }
}
