import { Module } from '@nestjs/common';
import { EspacesController, HorairesController } from './priere.controller';
import { PriereService } from './priere.service';

@Module({
  controllers: [HorairesController, EspacesController],
  providers: [PriereService],
})
export class PriereModule {}
