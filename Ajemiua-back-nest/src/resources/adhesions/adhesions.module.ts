import { Module } from '@nestjs/common';
import { MembresModule } from '../membres/membres.module';
import { AdhesionsController } from './adhesions.controller';
import { AdhesionsService } from './adhesions.service';

@Module({
  imports: [MembresModule],
  controllers: [AdhesionsController],
  providers: [AdhesionsService],
})
export class AdhesionsModule {}
