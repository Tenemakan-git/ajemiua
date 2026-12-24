import { Global, Module } from '@nestjs/common';
import { PiecesJointesService } from './pieces-jointes.service';

/** Outils partagés par les modules de contenu. */
@Global()
@Module({
  providers: [PiecesJointesService],
  exports: [PiecesJointesService],
})
export class CommunModule {}
