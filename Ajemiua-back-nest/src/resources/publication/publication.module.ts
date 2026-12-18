import { Global, Module } from '@nestjs/common';
import { AnnoncesService } from './annonces.service';
import { PlanificateurService } from './planificateur.service';

/** Annonces de publication et tâches à heure fixe (global : utilisé par les actualités et les événements). */
@Global()
@Module({
  providers: [AnnoncesService, PlanificateurService],
  exports: [AnnoncesService],
})
export class PublicationModule {}
