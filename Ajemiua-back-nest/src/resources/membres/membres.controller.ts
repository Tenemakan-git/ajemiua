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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from 'src/auth/types/authenticated-user';
import {
  FichierEnvoye,
  TAILLE_MAX_FICHIER,
} from 'src/infrastructure/storage/fichiers';
import { PermissionCodes } from 'src/shared/constants/permission-codes';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import { Permissions } from 'src/shared/decorators/route-access.decorator';
import { ActionJournal } from 'src/shared/decorators/journal.decorator';
import { toId } from 'src/shared/utils/id';
import {
  CreerMembreDto,
  ImportMembresDto,
  ModifierMembreDto,
  ReinitialiserMotDePasseDto,
  RemplacerMembreDto,
} from './dto/membre.dto';
import { MembresService } from './membres.service';

/** Gestion des comptes par le bureau (pas d'inscription publique). */
@ApiTags('Membres')
@ApiBearerAuth()
@Controller('auth/admin/users')
export class MembresController {
  constructor(private readonly membres: MembresService) {}

  @Permissions(PermissionCodes.members.read)
  @Get()
  lister() {
    return this.membres.lister();
  }

  @Permissions(PermissionCodes.members.create)
  @Post()
  creer(@Body() dto: CreerMembreDto) {
    return this.membres.creer(dto);
  }

  @Permissions(PermissionCodes.members.create)
  @ActionJournal('importer')
  @Post('import-excel')
  @HttpCode(201)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: TAILLE_MAX_FICHIER } }),
  )
  importer(
    @UploadedFile() fichier: Express.Multer.File | undefined,
    @Body() dto: ImportMembresDto,
  ) {
    return this.membres.importer(fichier, dto.default_password);
  }

  @Permissions(PermissionCodes.members.read)
  @Get(':id')
  detail(@Param('id') id: string) {
    return this.membres.detail(toId(id));
  }

  @Permissions(PermissionCodes.members.update)
  @Put(':id')
  remplacer(
    @Param('id') id: string,
    @Body() dto: RemplacerMembreDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.membres.modifier(toId(id), dto, user);
  }

  @Permissions(PermissionCodes.members.update)
  @Patch(':id')
  modifier(
    @Param('id') id: string,
    @Body() dto: ModifierMembreDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.membres.modifier(toId(id), dto, user);
  }

  @Permissions(PermissionCodes.members.update)
  @ActionJournal('reinitialiser')
  @Post(':id/reset-password')
  @HttpCode(200)
  reinitialiserMotDePasse(
    @Param('id') id: string,
    @Body() dto: ReinitialiserMotDePasseDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.membres.reinitialiserMotDePasse(
      toId(id),
      dto.default_password,
      user,
    );
  }

  @Permissions(PermissionCodes.members.update)
  @ActionJournal('modifier')
  @Post(':id/photo')
  @HttpCode(200)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('photo', { limits: { fileSize: TAILLE_MAX_FICHIER } }),
  )
  changerPhoto(
    @Param('id') id: string,
    @UploadedFile() fichier: FichierEnvoye | undefined,
  ) {
    return this.membres.changerPhoto(toId(id), fichier);
  }

  @Permissions(PermissionCodes.members.update)
  @ActionJournal('modifier')
  @Delete(':id/photo')
  retirerPhoto(@Param('id') id: string) {
    return this.membres.retirerPhoto(toId(id));
  }

  @Permissions(PermissionCodes.members.delete)
  @Delete(':id')
  @HttpCode(204)
  async supprimer(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.membres.supprimer(toId(id), user);
  }
}
