import { Module } from '@nestjs/common';
import { AppConfigModule } from 'src/config/app-config.service';
import { LoggerModule } from './logger/logger.module';
import { PrismaModule } from './prisma/prisma.module';
import { RequestContextModule } from './request-context/request-context.module';

@Module({
  imports: [AppConfigModule, RequestContextModule, PrismaModule, LoggerModule],
})
export class CoreModule {}
