import { Module } from '@nestjs/common';
import { RolesModule } from '../roles/roles.module';
import { MembresController } from './membres.controller';
import { MembresService } from './membres.service';

@Module({
  imports: [RolesModule],
  controllers: [MembresController],
  providers: [MembresService],
  exports: [MembresService],
})
export class MembresModule {}
