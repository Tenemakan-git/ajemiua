import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { JournalController } from './journal.controller';
import { JournalInterceptor } from './journal.interceptor';
import { JournalService } from './journal.service';

@Module({
  controllers: [JournalController],
  providers: [
    JournalService,
    { provide: APP_INTERCEPTOR, useClass: JournalInterceptor },
  ],
})
export class JournalModule {}
