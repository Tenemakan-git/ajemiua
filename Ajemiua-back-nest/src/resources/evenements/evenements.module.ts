import { Module } from '@nestjs/common';
import {
  EvenementsController,
  InscriptionsController,
} from './evenements.controller';
import { EvenementsService } from './evenements.service';
import { InscriptionsService } from './inscriptions.service';

@Module({
  controllers: [EvenementsController, InscriptionsController],
  providers: [EvenementsService, InscriptionsService],
})
export class EvenementsModule {}
