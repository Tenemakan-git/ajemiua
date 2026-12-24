import { Controller, Get, Req } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { Request } from 'express';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { Public } from 'src/shared/decorators/route-access.decorator';
import { ErreurApi } from 'src/shared/errors';

const RESSOURCES = [
  'roles',
  'permissions',
  'role-permissions',
  'actualites',
  'evenements',
  'inscriptions-evenement',
  'archives',
  'rappel-islamique',
  'ressourceislamique',
  'userroles',
  'galerie',
  'prayer-times',
  'prayer-spaces',
  'dashboard-stats',
];

@ApiExcludeController()
@SkipThrottle()
@Controller()
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  /** Sonde de santé (Docker / Coolify) : vérifie aussi que la base répond. */
  @Public()
  @Get(['', 'health'])
  async sante() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ErreurApi(503, 'Base de données indisponible.');
    }
    return { status: 'ok' };
  }

  /** GET /api/ : liste des ressources, comme la racine du routeur DRF. */
  @Public()
  @Get('api')
  racineApi(@Req() req: Request) {
    const base = `${req.protocol}://${req.get('host')}/api`;
    return Object.fromEntries(RESSOURCES.map((r) => [r, `${base}/${r}/`]));
  }
}
