import { Module } from '@nestjs/common';
import { EspacesController, HorairesController } from './priere.controller';
import { PriereService } from './priere.service';
import { SignalementsController, SignalementsService } from './signalements';

@Module({
  controllers: [HorairesController, EspacesController, SignalementsController],
  providers: [PriereService, SignalementsService],
})
export class PriereModule {}
