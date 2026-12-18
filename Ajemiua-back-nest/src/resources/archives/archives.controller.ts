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
import { Permissions } from 'src/shared/decorators/route-access.decorator';
import { toId } from 'src/shared/utils/id';
import { ArchivesService } from './archives.service';
import { CreerArchiveDto, ModifierArchiveDto } from './dto/archive.dto';

const { archives } = PermissionCodes;

@ApiTags('Archives')
@ApiBearerAuth()
@Controller('api/archives')
@UseInterceptors(AnyFilesInterceptor())
export class ArchivesController {
  constructor(private readonly service: ArchivesService) {}

  @Permissions(archives.read)
  @Get()
  lister() {
    return this.service.lister();
  }

  @Permissions(archives.read)
  @Get(':id')
  detail(@Param('id') id: string) {
    return this.service.detail(toId(id));
  }

  @Permissions(archives.create)
  @Post()
  creer(@Body() dto: CreerArchiveDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.creer(dto, user.utilisateur.id);
  }

  @Permissions(archives.update)
  @Put(':id')
  remplacer(@Param('id') id: string, @Body() dto: CreerArchiveDto) {
    return this.service.modifier(toId(id), dto);
  }

  @Permissions(archives.update)
  @Patch(':id')
  modifier(@Param('id') id: string, @Body() dto: ModifierArchiveDto) {
    return this.service.modifier(toId(id), dto);
  }

  @Permissions(archives.delete)
  @Delete(':id')
  @HttpCode(204)
  async supprimer(@Param('id') id: string) {
    await this.service.supprimer(toId(id));
  }
}
