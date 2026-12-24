# AJEMIUA — API (NestJS 11 + Prisma 7 + PostgreSQL)

API de la plateforme AJEMIUA, organisée comme les autres projets de l'équipe (primadi-api, Kds-fils…) :
config YAML, `core/`, `shared/`, `infrastructure/`, un module par ressource dans `resources/`.

Elle expose **les mêmes routes et les mêmes champs** que l'ancien back Django (`../Ajemiua-back`) : le front Next.js marche
sans changement. La base part de zéro et suit les conventions Nest / Prisma (tables au pluriel en snake_case, ids `Int`,
`created_at` / `updated_at`, mots de passe bcrypt).

## Prérequis

- **Node.js 22 LTS** et **pnpm 10** (`npm install -g pnpm@10.6.1`).
- **PostgreSQL** (16 conseillé) en local, ou une base de dev distante.

## Lancer en local (Windows / PowerShell)

```powershell
cd Ajemiua-back-nest
pnpm install
copy .env.example .env     # puis remplir DATABASE_URL et JWT_SECRET
pnpm run db:generate       # client Prisma (src/generated/prisma)
pnpm run db:deploy         # crée les tables
pnpm run build
pnpm run create-admin -- --matricule ADMIN001 --telephone 0700000000   # demande le mot de passe
pnpm run start:dev         # http://localhost:8000  —  Swagger : /swagger
```

Front, dans un autre terminal :

```powershell
cd Ajemiua-front
$env:NEXT_PUBLIC_API_BASE_URL = "http://localhost:8000"; pnpm dev
```

Rôles, permissions et matrice du rôle admin sont créés tout seuls au démarrage (`RbacService.seed`).

## Organisation du code

```
src/
├── main.ts, app.module.ts
├── config/          config YAML (default / dev / prod, ${VARIABLE} lues dans .env) + AppConfig typé
├── core/            Prisma, journalisation, contexte de requête, log HTTP
├── shared/          décorateurs (@Public, @Permissions, @CurrentUser), codes de permission,
│                    validation (règles DTO aux messages DRF), filtre d'erreurs, utilitaires
├── infrastructure/  stockage des fichiers (images sur Cloudinary, documents sur disque), push (Firebase)
├── auth/            connexion, mots de passe (bcrypt), jetons JWT, stratégie JWT, gardes
├── resources/       un module par ressource : dto/, *.service.ts, *.controller.ts, *.module.ts
│   ├── membres, roles (RBAC), actualites, evenements (+ inscriptions), galerie, ressources,
│   ├── rappels, priere (horaires + espaces), archives (+ archivage auto), statistiques, push
│   └── commun/      pièces jointes, formulaires multipart, état des contenus (expiré, terminé…)
├── health/          GET / et /health (vérifie la base), GET /api/
├── scripts/         create-admin, seed
└── generated/       client Prisma (généré, non versionné)
prisma/
├── schema.prisma    modèles (camelCase) ↔ tables et colonnes (snake_case) via @map / @@map
└── migrations/      migrations Prisma (20261218120000_init)
```

### Règles à suivre

- **Toute route est privée par défaut** (gardes globales). `@Public()` pour l'ouvrir, `@Permissions(PermissionCodes.news.create)`
  pour exiger un droit. Tout nouveau code va dans `src/shared/constants/permission-codes.ts` (créé au démarrage).
- **Validation** : DTO avec les règles de `src/shared/validation/regles.ts` (`@Texte`, `@Choix`, `@Entier`, `@DateJour`…).
  Elles acceptent JSON et multipart et renvoient les erreurs au format DRF (`{"champ": ["message"]}`), lu par le front.
  DTO de modification : `Partiel(CreerXDto)`.
- **Erreurs** : `ErreurApi`, `ErreurChamps`, `introuvable()`, `interdit()` (`src/shared/errors.ts`) ; tout le reste
  est converti par `ErreursApiFilter` (`{"detail": "..."}`).
- **Réponses** : champs en snake_case français, identiques à l'ancienne API (fonctions `versApi` de chaque service).
- **Base** : tout changement de schéma = `pnpm run db:migrate` sur une base de dev, qui crée une migration dans
  `prisma/migrations` ; elle est relue puis appliquée sur la prod par `pnpm run db:deploy`.

## Scripts

| Commande | Rôle |
|---|---|
| `pnpm run start:dev` | API en mode développement (recompile à chaque modification) |
| `pnpm run build` / `pnpm run start:prod` | Compile dans `dist/` / démarre la version compilée |
| `pnpm run typecheck` / `pnpm run lint` | Vérification des types / ESLint |
| `pnpm run db:generate` | Génère le client Prisma |
| `pnpm run db:deploy` | Applique les migrations en attente |
| `pnpm run db:migrate` | Crée une nouvelle migration (base de dev uniquement) |
| `pnpm run db:studio` | Interface Prisma Studio |
| `pnpm run db:seed` | Rôles et permissions par défaut (après `build`) |
| `pnpm run create-admin -- --matricule … --telephone …` | Crée ou réinitialise un admin (`ADMIN_PASSWORD` ou saisie) |
| `pnpm test` | 14 scénarios de bout en bout (voir ci-dessous) |

## Tests

```powershell
pnpm run build
$env:TEST_DATABASE_URL = "postgresql://postgres:motdepasse@localhost:5432/postgres"; pnpm test
```

Le test crée une base temporaire `ajemiua_e2e_<horodatage>` sur ce serveur, y applique les migrations, lance l'API,
puis supprime cette base. Aucune autre base n'est touchée (l'utilisateur doit avoir le droit `CREATEDB`).

## Mise en production (Coolify)

Build pack **Dockerfile**, dossier `Ajemiua-back-nest`, port **8000**, healthcheck `/health`.
Stockage : images et vidéos sur Cloudinary (`CLOUDINARY_*`) ; documents (PDF, Word, PowerPoint) dans un **volume
persistant** monté sur `/app/uploads` (obligatoire : sans lui, les documents disparaissent à chaque redéploiement).

Variables : `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET` (48+ caractères aléatoires), `CORS_ORIGINS`,
`PUBLIC_BASE_URL`, `CLOUDINARY_*`, `FIREBASE_SERVICE_ACCOUNT_JSON`. Voir `.env.example`.

Les migrations ne sont **jamais** lancées automatiquement au démarrage du conteneur (`RUN_MIGRATIONS=false` par défaut) :
`pnpm run db:deploy` à la main, après relecture.
