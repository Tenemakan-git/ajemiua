import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AppConfig } from './config/app-config.service';
import { LoggerService } from './core/logger/logger.service';
import { StockageService } from './infrastructure/storage/stockage.service';
import { creerValidationPipe } from './shared/validation/validation.pipe';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });
  const logger = app.get(LoggerService);
  app.useLogger(logger);
  const config = app.get(AppConfig);

  app.enableCors({
    // En développement toutes les origines sont acceptées ; en production, CORS_ORIGINS.
    origin: config.isProduction ? config.corsOrigins : true,
    allowedHeaders: [
      'Authorization',
      'Content-Type',
      'Accept',
      'X-Push-Key',
      'X-Requested-With',
    ],
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });
  app.set('trust proxy', 1); // derrière le proxy Coolify : vraie IP pour la limitation de débit
  app.disable('x-powered-by');
  app.useGlobalPipes(creerValidationPipe());

  // Fichiers stockés en local : documents, et tout le reste sans Cloudinary
  app.useStaticAssets(app.get(StockageService).dossierLocal, {
    prefix: '/media/',
    index: false,
    dotfiles: 'deny',
  });

  if (config.swagger) {
    const document = new DocumentBuilder()
      .setTitle('API AJEMIUA')
      .setDescription(
        "API de l'Association des Jeunes Étudiants Musulmans de l'IUA",
      )
      .setVersion('2.0')
      .addBearerAuth()
      .build();
    SwaggerModule.setup(
      'swagger',
      app,
      () => SwaggerModule.createDocument(app, document),
      { jsonDocumentUrl: 'swagger.json' },
    );
  }

  app.enableShutdownHooks();
  await app.listen(config.port, '0.0.0.0');
  logger.log(
    `API démarrée sur http://localhost:${config.port}${config.swagger ? ' (Swagger : /swagger)' : ''}`,
    'AJEMIUA',
  );
}

bootstrap().catch((e) => {
  console.error(e);
  process.exit(1);
});
