import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { StatistiquesService } from './statistiques.service';

@ApiTags('Statistiques')
@ApiBearerAuth()
@Controller('api/dashboard-stats')
export class StatistiquesController {
  constructor(private readonly service: StatistiquesService) {}

  /** Chiffres du tableau de bord du bureau. */
  @Get()
  tableauDeBord() {
    return this.service.tableauDeBord();
  }
}
