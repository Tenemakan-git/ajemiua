import { Module } from '@nestjs/common';
import { PushModule } from './push/push.module';
import { StorageModule } from './storage/storage.module';

/** Services techniques partagés : stockage des fichiers (Cloudinary / disque) et notifications push (Firebase). */
@Module({
  imports: [StorageModule, PushModule],
})
export class InfrastructureModule {}
