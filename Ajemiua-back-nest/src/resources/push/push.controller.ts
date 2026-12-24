import { Body, Controller, Headers, HttpCode, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiProperty,
  ApiPropertyOptional,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AppConfig } from 'src/config/app-config.service';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { PushService } from 'src/infrastructure/push/push.service';
import { ActionJournal } from 'src/shared/decorators/journal.decorator';
import { PermissionCodes } from 'src/shared/constants/permission-codes';
import {
  Permissions,
  Public,
} from 'src/shared/decorators/route-access.decorator';
import { ErreurApi, interdit } from 'src/shared/errors';
import { Texte } from 'src/shared/validation/regles';

const LIMITE_PUSH = { default: { limit: 20, ttl: 60_000 } };

class JetonAppareilDto {
  @ApiProperty()
  @Texte({ requis: true })
  token: string;
}

class TestPushDto {
  @ApiPropertyOptional()
  @Texte({ vide: true })
  title?: string;

  @ApiPropertyOptional()
  @Texte({ vide: true })
  body?: string;

  @ApiPropertyOptional()
  @Texte({ vide: true })
  url?: string;
}

/** Enregistrement des navigateurs qui acceptent les notifications, et envoi de test. */
@ApiTags('Notifications push')
@Controller('push')
export class PushController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly push: PushService,
    private readonly config: AppConfig,
  ) {}

  /** Clé facultative (PUSH_PUBLIC_KEY) envoyée par le site dans l'en-tête X-Push-Key. */
  private verifierCle(cle: string | undefined) {
    const attendue = this.config.push.publicKey;
    if (attendue && (cle ?? '').trim() !== attendue)
      throw interdit('Invalid push key');
  }

  @Public()
  @Throttle(LIMITE_PUSH)
  @Post('register-token')
  @HttpCode(200)
  async enregistrer(
    @Body() dto: JetonAppareilDto,
    @Headers('x-push-key') cle?: string,
  ) {
    this.verifierCle(cle);
    await this.prisma.appareilPush.upsert({
      where: { token: dto.token },
      update: { isActive: true },
      create: { token: dto.token, isActive: true },
    });
    return { token: dto.token };
  }

  @Public()
  @Throttle(LIMITE_PUSH)
  @Post('unregister-token')
  @HttpCode(204)
  async retirer(
    @Body() dto: JetonAppareilDto,
    @Headers('x-push-key') cle?: string,
  ) {
    this.verifierCle(cle);
    await this.prisma.appareilPush.deleteMany({ where: { token: dto.token } });
  }

  @ApiBearerAuth()
  @Permissions(PermissionCodes.push.send)
  @ActionJournal('tester')
  @Post('test')
  @HttpCode(200)
  async tester(@Body() dto: TestPushDto) {
    try {
      return await this.push.diffuser(
        dto.title || 'AJEMIUA',
        dto.body || 'Notification de test',
        dto.url || '/',
      );
    } catch (e) {
      throw new ErreurApi(
        500,
        'Échec envoi notification (Firebase Admin non configuré ?)',
        { error: (e as Error).message },
      );
    }
  }
}
