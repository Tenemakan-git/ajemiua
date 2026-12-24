# AGENTS.md — Guide pour tout agent / modèle qui travaille sur AJEMIUA

> Point d'entrée unique. Lis ce fichier en entier, puis le document de `docs/` qui correspond à ta tâche.
> Langue du projet : **français** (code, UI, messages d'erreur API, commits).

## 1. Le projet en 30 secondes

AJEMIUA = **Association des Jeunes Étudiants Musulmans de l'IUA** (Institut Universitaire d'Abidjan, Côte d'Ivoire).
La plateforme comprend :

- un **site public** (PWA) : accueil, actualités, événements (avec inscription), galerie, bibliothèque de ressources islamiques, horaires et espaces de prière, rappels islamiques, à propos, contact ;
- un **espace membre** (`/profil`) : infos personnelles, mes inscriptions, changement de mot de passe ;
- un **tableau de bord d'administration** (`/dashboard`) : CRUD de tout le contenu, gestion des membres (création, import Excel/CSV), rôles et permissions (RBAC) ;
- des **notifications push** (Firebase Cloud Messaging) envoyées automatiquement à chaque nouveau contenu, et un **appel à la prière (adhan)** joué côté navigateur aux heures configurées.

Les comptes sont créés par un admin, ou à la suite d'une **demande d'adhésion** (`/authentification/adhesion`) que le bureau valide : matricule généré + mot de passe provisoire (`Etudiant123` par défaut), changement forcé à la 1ʳᵉ connexion. Ces règles se changent dans `/dashboard/parametres`.

## 2. Structure du dépôt

```
ajemiua-redesign/
├── AGENTS.md / CLAUDE.md     ← ce guide
├── docs/                     ← documentation détaillée (voir §5)
├── Ajemiua-back-nest/        ← API NestJS 11 + Prisma 7 + PostgreSQL (back ACTUEL, voir docs/08-migration-nestjs.md)
│   ├── src/                  ← config/ (YAML), core/, shared/, infrastructure/, auth/, resources/<ressource>/, scripts/
│   ├── prisma/               ← schema.prisma + migrations
│   ├── test/e2e.test.mjs     ← tests de bout en bout (pnpm test)
│   ├── Dockerfile            ← image de prod (déploiement sur Coolify)
│   └── README.md             ← lancement (Windows et Linux), déploiement Coolify
├── Ajemiua-back/             ← ancien back Django 5.2 + DRF (conservé pour retour arrière, ne plus le faire évoluer)
│   ├── requirements.txt      ← (doublon légèrement différent dans src/requirements.txt)
│   ├── Procfile              ← déploiement Railway (migrate + gunicorn)
│   ├── check_admin.py, create_admin.py, sync_userroles.py   ← scripts utilitaires
│   ├── POSTMAN_COLLECTION.json, POSTMAN_GUIDE.md
│   └── src/
│       ├── manage.py
│       ├── backend/          ← settings, urls racine, wsgi/asgi
│       ├── accounts/         ← CustomUser, login JWT, gestion membres, push FCM
│       ├── api/              ← tout le contenu (actualités, événements, ressources…), RBAC
│       └── staticfiles/      ← généré (collectstatic) — À IGNORER
└── Ajemiua-front/            ← Next.js 14 (App Router) + Tailwind v4 + shadcn/ui
    ├── app/                  ← routes (pages publiques, /dashboard, /authentification…)
    ├── components/           ← ui/ (shadcn), sections/, layout/, dashboard/, animations/…
    ├── lib/api/              ← accès à l'API : client HTTP unique + un module par domaine (`import { api } from "@/lib/api"`)
    ├── lib/push, lib/prayer, lib/pwa
    ├── configs/config.ts     ← URL de l'API (variable d'environnement) et clé push
    ├── contexts/AuthContext.tsx, hooks/use-permissions.ts
    ├── types/                ← types TS des entités
    └── public/               ← logos, icônes PWA, sw.js (généré), firebase-config.js, audio adhan
```

À ignorer lors des analyses : `Ajemiua-back/src/staticfiles/`, `node_modules/`, `.next/`, `public/sw.js` et `public/fallback-*.js` (générés par next-pwa), `components/ui/*` (code vendored shadcn, à ne modifier que volontairement).

## 3. Lancer en local (résumé — détails dans `docs/07-lancer-et-deployer.md`)

Prérequis : Node.js 22 LTS, pnpm 10 et PostgreSQL (back). L'utilisateur est sous **Windows / PowerShell** : donner les commandes PowerShell.

```powershell
# Backend NestJS (PostgreSQL ; documents dans uploads/, images sur Cloudinary si configuré)
cd Ajemiua-back-nest
pnpm install
copy .env.example .env                 # remplir DATABASE_URL et JWT_SECRET
pnpm run db:generate; pnpm run db:deploy   # db:deploy seulement sur une base vide
pnpm run build
pnpm run create-admin -- --matricule ADMIN001 --telephone 0700000000
pnpm run start:dev                     # http://localhost:8000  (Swagger : /swagger)

# Frontend (autre terminal)
cd Ajemiua-front
pnpm install
$env:NEXT_PUBLIC_API_BASE_URL = "http://localhost:8000"; pnpm dev   # http://localhost:3000
```

⚠️ Sans `NEXT_PUBLIC_API_BASE_URL`, le front appelle `http://localhost:8000`. En production (Vercel), cette variable doit pointer vers l'API sur Coolify.
⚠️ Images et vidéos sur Cloudinary, documents (PDF…) dans `uploads/` servi sur `/media/` (en prod : volume persistant sur `/app/uploads`). Sans `CLOUDINARY_*`, tout va dans `uploads/`.

## 4. Conventions à respecter

- **Langue** : noms de modèles/champs majoritairement en français (`Actualite`, `titre`, `contenu`, `lieu_nom`…), avec quelques modèles récents en anglais (`PrayerSpace`, `PrayerTimeConfig`). Garder le français pour tout nouveau champ métier et toute chaîne visible.
- **Back (NestJS, `Ajemiua-back-nest/`)** : même architecture que les autres projets de l'équipe (primadi-api). Un module par ressource dans `src/resources/<ressource>/` (`dto/`, `*.service.ts`, `*.controller.ts`, `*.module.ts`), routes `/api/<nom>/` ; auth et membres à la racine (`/login/`, `/auth/admin/users/`…). Validation : DTO avec les règles de `src/shared/validation/regles.ts` (`@Texte`, `@Choix`, `@Entier`…), qui acceptent JSON et multipart et renvoient les erreurs au format DRF (`{"detail": "..."}` ou `{"champ": ["..."]}`) ; DTO de modification = `Partiel(CreerXDto)`. Base : `prisma/schema.prisma` aux conventions Nest/Prisma (modèles et champs camelCase, tables au pluriel et colonnes en snake_case via `@map`/`@@map`, ids `Int`, `created_at`/`updated_at`) ; plus aucune table propre à Django. Tout changement de schéma = `pnpm run db:migrate` (base de dev) puis relecture de la migration créée dans `prisma/migrations`.
- **Permissions** : toute route est privée par défaut (gardes globales). `@Public()` pour ouvrir, `@Permissions(PermissionCodes.<module>.<action>)` pour exiger un code. Les codes sont dans `src/shared/constants/permission-codes.ts` et créés au démarrage par `RbacService.seed()` : y ajouter tout nouveau code, et le vérifier côté front via `can()`.
- **Front** : pages publiques = composition de `components/sections/*` entre `<Header/>` et `<Footer/>`. Pages dashboard = `"use client"` + `<DashboardLayout>` + `usePermissions().can("module:action")`. Les appels API passent tous par `api.<domaine>.<action>()` de `@/lib/api` (client unique : jeton, refresh JWT sur 401, erreurs DRF → `ErreurApi` avec erreurs par champ) ; jamais de `fetch` direct dans un écran. Voir `docs/04-frontend.md` § Couche données.
- **Style** : Tailwind v4 (config dans `app/globals.css`, pas de `tailwind.config`), composants shadcn « new-york », icônes `lucide-react`, animations `framer-motion`. Couleurs de marque : tokens `ajemiua-*` (voir `docs/05-design-actuel.md`).
- **Alias d'import** : `@/` = racine de `Ajemiua-front`.
- Tests : back NestJS → `pnpm run build`, puis `pnpm test` avec `TEST_DATABASE_URL` (connexion à un serveur PostgreSQL de dev ; le test crée puis supprime sa propre base). 21 scénarios de bout en bout. `pnpm run lint` et `pnpm run typecheck` doivent rester propres. Front : aucun runner. Le build Next ignore les erreurs TS et ESLint (`next.config.mjs`).

## 5. Documentation détaillée

| Fichier | Contenu |
|---|---|
| `docs/01-architecture.md` | Vue d'ensemble, flux (auth, upload, push, adhan), hébergement |
| `docs/02-backend.md` | Modèles de données, RBAC, signaux, règles métier, scripts |
| `docs/03-api.md` | Référence complète des endpoints (méthodes, permissions, payloads) |
| `docs/04-frontend.md` | Routes, composants, services API, état, PWA/push |
| `docs/05-design-actuel.md` | Design system actuel (couleurs, typo, layouts, patterns) |
| `docs/06-points-faibles.md` | Audit : bugs, failles, dette technique, priorités pour la refonte |
| `docs/07-lancer-et-deployer.md` | Variables d'environnement, lancement, déploiement |
| `docs/08-migration-nestjs.md` | Back NestJS : compatibilité avec Django, permissions, failles corrigées, différences |

## 6. Règles pour les agents

1. **Ne jamais committer de secrets.** `public/firebase-config.js` contient une config Firebase Web (publique par nature) ; les clés serveur (`FIREBASE_SERVICE_ACCOUNT_JSON`, `CLOUDINARY_API_SECRET`, `SECRET_KEY`) restent en variables d'environnement.
2. **Contrat API** : le front dépend des noms de champs exacts (FR). Toute modification d'une réponse doit être répercutée dans `Ajemiua-front/types/` et `lib/api/`. Documenter le changement dans `docs/03-api.md`.
3. **Permissions** : toute nouvelle action protégée côté back doit avoir un code `module:action` ajouté dans `src/shared/constants/permission-codes.ts` et être vérifiée côté front via `can()`.
4. **Base de données** : schéma géré par les migrations Prisma (`prisma/migrations`). Sur la prod, les migrations sont relues puis appliquées à la main (`pnpm run db:deploy`) ; jamais `prisma db push` ni `migrate reset`, et `RUN_MIGRATIONS` reste à `false` dans Coolify. La base de prod part de zéro (l'ancienne base Django n'a jamais servi : rien à reprendre).
5. **Mettre à jour la doc** (`docs/`) dans le même changement que le code.
6. Statut de la refonte (15/12/2026) : étape 1 « socle back » faite sous forme de réécriture NestJS, refaite le 18/12/2026 en NestJS 11 + Prisma 7 sur le modèle de primadi-api (`docs/08-migration-nestjs.md`), pas encore déployée en prod (cible : Coolify, plus Railway). Design et front : refonte des pages publiques faite sur la branche `refonte-design` (accueil, à propos, contact, espaces de prière, événements, ressources, galerie ; voir `docs/05-design-actuel.md`), non poussée ; actualités, vie étudiante, profil et dashboard gardent leur mise en page (nouvelles couleurs seulement).
