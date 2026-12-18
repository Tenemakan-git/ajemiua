import { Module } from '@nestjs/common';
import { ArchivageService } from './archivage.service';
import { ArchivesController } from './archives.controller';
import { ArchivesService } from './archives.service';

@Module({
  controllers: [ArchivesController],
  providers: [ArchivesService, ArchivageService],
})
export class ArchivesModule {}
