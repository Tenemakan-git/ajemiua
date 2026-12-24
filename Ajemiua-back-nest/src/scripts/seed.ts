/**
 * Seed idempotent : rôles par défaut (étudiant, admin, bureau, moderateur), codes de permission
 * (src/shared/constants/permission-codes.ts), toutes les permissions données au rôle admin.
 * L'API fait la même chose à chaque démarrage ; ce script sert après `db:deploy` sur une base neuve.
 *
 *   pnpm run build && pnpm run db:seed
 */
import { PrismaService } from 'src/core/prisma/prisma.service';
import { demarrerContexte, terminer } from './outils';

async function main() {
  const app = await demarrerContexte();
  try {
    const prisma = app.get(PrismaService);
    const [roles, permissions] = await Promise.all([
      prisma.role.count(),
      prisma.permission.count(),
    ]);
    console.log(
      `✅ Seed terminé : ${roles} rôle(s), ${permissions} permission(s).`,
    );
  } finally {
    await app.close();
  }
}

main().catch(terminer);
