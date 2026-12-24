# 07 — Lancer, configurer et déployer

## Prérequis

- **Node.js 22 LTS** et **pnpm 10** (back et front ; `packageManager` dans chaque `package.json`).
- **PostgreSQL** (16 conseillé) pour le back : en local, ou une base de dev distante.
- Optionnel en local : compte Cloudinary (images, vidéos) et projet Firebase (push). Sans Cloudinary, le back stocke tous les fichiers en local (`uploads/`). En prod : images et vidéos sur Cloudinary, documents dans un volume persistant monté sur `/app/uploads`.
- Python 3.11+ uniquement pour l'ancien back Django.

## Backend NestJS (actuel) — `Ajemiua-back-nest/`

NestJS 11 + Prisma 7 + PostgreSQL, organisé comme les autres projets de l'équipe (primadi-api). Sous Windows (PowerShell) :

```powershell
cd Ajemiua-back-nest
pnpm install
copy .env.example .env            # remplir DATABASE_URL et JWT_SECRET
pnpm run db:generate              # client Prisma
pnpm run db:deploy                # crée les tables
pnpm run build
pnpm run create-admin -- --matricule ADMIN001 --telephone 0700000000   # mot de passe demandé au clavier
pnpm run start:dev                # http://localhost:8000 — Swagger : http://localhost:8000/swagger
```

- Les rôles et les 45 permissions sont créés au démarrage. Aucun admin n'est créé automatiquement : utiliser `create-admin`.
- Tests : `pnpm run build`, puis `$env:TEST_DATABASE_URL = "postgresql://…/postgres"; pnpm test` (le test crée puis supprime sa propre base temporaire).
- Toutes les variables sont décrites dans `Ajemiua-back-nest/.env.example`. Les principales :

| Variable | Rôle | Défaut |
|---|---|---|
| `NODE_ENV` | `production` en prod (CORS restreint, Swagger désactivé, variables obligatoires) | — |
| `JWT_SECRET` | signature des JWT ; en prod obligatoire (≥ 32 caractères) | clé aléatoire à chaque démarrage (dev) |
| `DATABASE_URL` | PostgreSQL | obligatoire |
| `CORS_ORIGINS` | origines autorisées en prod | `https://ajemiua-front.vercel.app,http://localhost:3000` |
| `APP_TIMEZONE` | fuseau des dates/heures envoyées sans fuseau | `Africa/Abidjan` |
| `CLOUDINARY_*`, `FIREBASE_SERVICE_ACCOUNT_JSON`/`_FILE`, `PUSH_PUBLIC_KEY`, `FRONTEND_BASE_URL` | comme pour Django | — |
| `DEFAULT_MEMBER_PASSWORD` | mot de passe provisoire des nouveaux membres | `Etudiant123` |
| `PORT` | port HTTP | `8000` |
| `PUBLIC_BASE_URL` | URL publique de l'API (liens des fichiers stockés en local) | `http://localhost:8000` |

Déploiement : sur **Coolify** (décision du 15/12/2026, plus Railway), avec le `Dockerfile` de `Ajemiua-back-nest/` (Base Directory `/Ajemiua-back-nest`, port 8000, healthcheck `/health`). Base PostgreSQL Coolify neuve (l'ancienne base n'a jamais servi : rien à reprendre). Les migrations Prisma ne tournent **pas** au démarrage du conteneur (`RUN_MIGRATIONS=false`). Première mise en service : `pnpm run db:deploy`, puis `pnpm run create-admin`.

## Ancien backend Django — `Ajemiua-back/` (retour arrière uniquement)

```bash
cd Ajemiua-back
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cd src
export DEBUG=True                       # obligatoire sans DATABASE_URL
../.venv/bin/python manage.py migrate   # crée rôles, permissions, admin ADMIN001/adminpassword
../.venv/bin/python manage.py runserver # http://localhost:8000
```


### Sous Windows (PowerShell)

Sous Windows, l'environnement virtuel utilise `Scripts\` au lieu de `bin/`, et les variables se définissent avec `$env:` :

```powershell
cd Ajemiua-back
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
cd src
$env:DEBUG = "True"
..\.venv\Scripts\python manage.py migrate
..\.venv\Scripts\python manage.py runserver
```

Pour le front : `$env:NEXT_PUBLIC_API_BASE_URL = "http://localhost:8000"; pnpm dev`.
Si PowerShell bloque l'activation du venv (`Activate.ps1`), il n'est pas nécessaire de l'activer : appeler directement les exécutables de `.venv\Scripts\` comme ci-dessus.

- Swagger : `http://localhost:8000/swagger/` · Admin Django : `/admin/` (créer un superuser avec `createsuperuser` : champs matricule, nom, prenom, telephone).
- Base locale : `src/db.sqlite3`.

### Variables d'environnement backend

| Variable | Rôle | Défaut |
|---|---|---|
| `SECRET_KEY` | clé Django + signature JWT | valeur insecure codée en dur |
| `DEBUG` | `True` pour le dev (CORS ouvert, pas besoin de `DATABASE_URL`) | `False` |
| `ALLOWED_HOSTS` | liste séparée par virgules | `*` |
| `DATABASE_URL` | PostgreSQL (obligatoire en prod) | SQLite |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | stockage des médias | — (uploads impossibles sans) |
| `FIREBASE_SERVICE_ACCOUNT_JSON` ou `FIREBASE_SERVICE_ACCOUNT_FILE` | envoi des push | — (push désactivés silencieusement) |
| `PUSH_PUBLIC_KEY` | clé partagée attendue dans `X-Push-Key` | — (contrôle désactivé) |
| `FRONTEND_BASE_URL` / `NEXT_PUBLIC_SITE_URL` | base des liens dans les notifications | `https://ajemiua-front.vercel.app` |

CORS en prod : seule l'origine `https://ajemiua-front.vercel.app` est autorisée (codée en dur dans `settings.py`).

## Frontend

```bash
cd Ajemiua-front
pnpm install
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000 pnpm dev   # http://localhost:3000
pnpm build && pnpm start                                  # production locale
PWA_DEV=1 pnpm dev                                         # tester le service worker en dev
```

### Variables d'environnement frontend

| Variable | Rôle | Défaut |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | URL de l'API | `http://localhost:8000` — sur Vercel : URL de l'API sur Coolify (obligatoire) |
| `NEXT_PUBLIC_SITE_URL` | `metadataBase` | `http://localhost:3000` |
| `NEXT_PUBLIC_PUSH_PUBLIC_KEY` | envoyé en `X-Push-Key` | — |
| `VERCEL` | active `@vercel/analytics` quand `=1` | — |

La configuration Firebase Web et la clé VAPID sont dans `public/firebase-config.js` (fichier statique).

## Mode démo du front (sans back)

`NEXT_PUBLIC_DEMO=1` remplace l'API par un faux serveur dans le navigateur (`lib/api/demo/`, chargé seulement dans ce mode) : site public, Mon espace et bureau marchent avec des données fictives, et les modifications restent dans le `localStorage` du navigateur (« Réinitialiser la démo » sur la page de connexion). Aucun appel réseau vers l'API.

- Comptes : `AJM-IUA-24-0001` (bureau, tous les droits) et `AJM-IUA-25-0042` (membre), mot de passe `Demo2026` (`lib/api/demo/comptes.ts`), affichés sur la page de connexion.
- Sur Vercel : variable `NEXT_PUBLIC_DEMO` = `1` dans l'environnement **Preview** seulement, puis redéployer (la variable est lue au build). Jamais en Production.
- Limites : les notifications push et l'import Excel/CSV renvoient « indisponible en mode démo » ; les photos envoyées ne s'affichent que jusqu'au rechargement de la page ; les PDF joints ne sont pas gardés ; « déconnecter tout le monde » est simulé.

## Hébergement (décision du 17/12/2026)

- **Backend** : API NestJS (`Ajemiua-back-nest/`) et PostgreSQL sur le **VPS Coolify** (voir plus haut). Railway est abandonné : on ne s'en occupe plus.
- **Frontend** : **Vercel**. Variable obligatoire dans le projet Vercel : `NEXT_PUBLIC_API_BASE_URL` = URL publique de l'API sur Coolify. Côté API, `CORS_ORIGINS` doit contenir le domaine Vercel.
- Pas de CI/CD configurée dans le dépôt. Le back a un `Dockerfile` (`Ajemiua-back-nest/`).

## Comptes de test

Back NestJS : créer l'admin avec `pnpm run create-admin` (plus de mot de passe par défaut). Ancien back Django : après `migrate`, `ADMIN001` / `adminpassword`. Créer ensuite des membres depuis `/dashboard/members` (mot de passe par défaut `Etudiant123`, changement forcé à la 1ʳᵉ connexion).
