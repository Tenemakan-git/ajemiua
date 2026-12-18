import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import loadYmlConfig from './load-yml-config';
import databaseConfig from 'src/core/prisma/database.config';

@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      load: [loadYmlConfig, databaseConfig],
    }),
  ],
})
export class ConfigModule {}
