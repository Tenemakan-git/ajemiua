import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import {
  FichierEnvoye,
  TAILLE_MAX_FICHIER,
} from 'src/infrastructure/storage/fichiers';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from 'src/shared/decorators/current-user.decorator';
import {
  AvantChangementMotDePasse,
  Public,
} from 'src/shared/decorators/route-access.decorator';
import { LIMITE_CONNEXION } from './auth.constants';
import { AuthService } from './auth.service';
import {
  ChangerMotDePasseDto,
  ConnexionDto,
  DeconnexionDto,
  ModifierProfilDto,
  RafraichirDto,
} from './dto/auth.dto';
import type { AuthenticatedUser } from './types/authenticated-user';

/** Connexion par matricule, jetons, profil de l'utilisateur connecté. Routes à la racine (pas sous /api). */
@ApiTags('Authentification')
@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle(LIMITE_CONNEXION)
  @Post('login')
  @HttpCode(200)
  connexion(@Body() dto: ConnexionDto) {
    return this.auth.connexion(dto.matricule, dto.password);
  }

  @Public()
  @Throttle(LIMITE_CONNEXION)
  @Post('auth/admin/login')
  @HttpCode(200)
  connexionAdmin(@Body() dto: ConnexionDto) {
    return this.auth.connexionAdmin(dto.matricule, dto.password);
  }

  @Public()
  @Post('token/refresh')
  @HttpCode(200)
  rafraichir(@Body() dto: RafraichirDto) {
    return this.auth.rafraichir(dto.refresh);
  }

  @ApiBearerAuth()
  @AvantChangementMotDePasse()
  @Post('logout')
  @HttpCode(205)
  async deconnexion(@Body() dto: DeconnexionDto) {
    await this.auth.deconnexion(dto.refresh ?? '');
  }

  @ApiBearerAuth()
  @AvantChangementMotDePasse()
  @Get('user')
  moi(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.moi(user);
  }

  @ApiBearerAuth()
  @Put('user')
  remplacerProfil(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ModifierProfilDto,
  ) {
    return this.auth.modifierProfil(user, dto);
  }

  @ApiBearerAuth()
  @Patch('user')
  modifierProfil(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ModifierProfilDto,
  ) {
    return this.auth.modifierProfil(user, dto);
  }

  @ApiBearerAuth()
  @Post('user/photo')
  @HttpCode(200)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('photo', { limits: { fileSize: TAILLE_MAX_FICHIER } }),
  )
  changerPhoto(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() fichier: FichierEnvoye | undefined,
  ) {
    return this.auth.changerPhoto(user, fichier);
  }

  @ApiBearerAuth()
  @Delete('user/photo')
  retirerPhoto(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.retirerPhoto(user);
  }

  @ApiBearerAuth()
  @AvantChangementMotDePasse()
  @Get('user/permissions')
  mesPermissions(@CurrentUser() user: AuthenticatedUser) {
    return user.permissions;
  }

  @ApiBearerAuth()
  @Throttle(LIMITE_CONNEXION)
  @AvantChangementMotDePasse()
  @Post('change-password')
  @HttpCode(200)
  changerMotDePasse(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangerMotDePasseDto,
  ) {
    return this.auth.changerMotDePasse(user, dto);
  }
}
