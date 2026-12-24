import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { PermissionsGuard } from './auth/guards/permissions.guard';
import { ConfigModule } from './config/config.module';
import { CoreModule } from './core/core.module';
import { HealthController } from './health/health.controller';
import { InfrastructureModule } from './infrastructure/infrastructure.module';
import { ActualitesModule } from './resources/actualites/actualites.module';
import { CommunModule } from './resources/commun/commun.module';
import { ArchivesModule } from './resources/archives/archives.module';
import { EvenementsModule } from './resources/evenements/evenements.module';
import { GalerieModule } from './resources/galerie/galerie.module';
import { MembresModule } from './resources/membres/membres.module';
import { PriereModule } from './resources/priere/priere.module';
import { PushController } from './resources/push/push.controller';
import { RappelsModule } from './resources/rappels/rappels.module';
import { RessourcesModule } from './resources/ressources/ressources.module';
import { RolesModule } from './resources/roles/roles.module';
import { AdhesionsModule } from './resources/adhesions/adhesions.module';
import { JournalModule } from './resources/journal/journal.module';
import { ParametresModule } from './resources/parametres/parametres.module';
import { PublicationModule } from './resources/publication/publication.module';
import { StatistiquesModule } from './resources/statistiques/statistiques.module';
import { ErreursApiFilter } from './shared/filters/erreurs-api.filter';
import { RequestContextInterceptor } from './shared/interceptors/request-context.interceptor';

@Module({
  imports: [
    ConfigModule,
    CoreModule,
    InfrastructureModule,
    CommunModule,
    // Limite générale large ; connexion, inscriptions et push ont leur propre limite plus stricte.
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 300 }]),
    ParametresModule,
    PublicationModule,
    JournalModule,
    AuthModule,
    RolesModule,
    MembresModule,
    AdhesionsModule,
    ActualitesModule,
    EvenementsModule,
    GalerieModule,
    RessourcesModule,
    RappelsModule,
    PriereModule,
    ArchivesModule,
    StatistiquesModule,
  ],
  controllers: [HealthController, PushController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
    { provide: APP_INTERCEPTOR, useClass: RequestContextInterceptor },
    { provide: APP_FILTER, useClass: ErreursApiFilter },
  ],
})
export class AppModule {}
