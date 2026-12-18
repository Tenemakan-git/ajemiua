import { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from 'src/app.module';

/**
 * Démarre l'application sans serveur HTTP (pour les scripts en ligne de commande).
 * Au démarrage, les rôles et permissions par défaut sont créés (RbacService.seed).
 */
export async function demarrerContexte(): Promise<INestApplicationContext> {
  return NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
}

export function terminer(e: unknown): never {
  console.error(`❌ ${(e as Error).message}`);
  process.exit(1);
}
