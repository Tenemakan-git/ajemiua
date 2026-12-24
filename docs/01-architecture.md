# 01 — Architecture

> Les flux ci-dessous sont identiques avec le back NestJS, sauf : push envoyés en arrière-plan, archivage par tâche de fond, admin créé par `pnpm run create-admin`. Voir `08-migration-nestjs.md`.

## Vue d'ensemble

```
 Navigateur / PWA (Next.js 14, Vercel : ajemiua-front.vercel.app)
   │  fetch JSON / multipart, JWT Bearer (localStorage)
   ▼
 API REST — NestJS `Ajemiua-back-nest/` sur le VPS Coolify
   (Railway abandonné ; l'ancien Django reste dans le dépôt pour retour arrière)
   ├── PostgreSQL (VPS Coolify, via DATABASE_URL ; Prisma 7)
   ├── Cloudinary (images et vidéos)
   ├── Volume persistant Coolify /app/uploads (documents : PDF, Word, PowerPoint ; servis sur /media/)
   └── Firebase Admin SDK → FCM (notifications push web)
```

- Pas de rendu serveur des données (sauf `app/actualites/[id]/page.tsx`, composant serveur avec `revalidate: 60`). Toutes les autres pages chargent leurs données **côté client** (`useEffect` + `fetch`), sans cache ni bibliothèque de data fetching.
- Pas de websocket, pas de tâche asynchrone (Celery…) : les notifications push partent **synchrone** dans `transaction.on_commit` après création d'un contenu.

## Flux d'authentification

1. Un admin crée le membre (`POST /auth/admin/users/` ou import Excel). Le **matricule** est généré : `AJM-IUA` + année sur 2 chiffres + rang sur 4 chiffres, qui repart à 0001 chaque année (ex. `AJM-IUA-26-0315`). Il ne dépend pas de la filière, déjà sur la carte de membre. Un matricule supprimé n'est jamais réattribué. Mot de passe par défaut `Etudiant123` (ou `default_password`).
2. Le membre se connecte : `POST /login/ {matricule, password}` → profil + `tokens.access` (15 min) + `tokens.refresh` (14 j, rotation + blacklist).
3. Si `password_changed=false`, la réponse contient `password_change_required: true` → le front redirige vers `/authentification/change-password` (`POST /change-password/`).
4. Le front stocke `access_token`, `refresh_token` et `user` dans **localStorage**. Le client HTTP (`lib/api/client.ts`) rejoue la requête après `POST /token/refresh/` en cas de 401 (un seul rafraîchissement partagé entre les requêtes simultanées) ; si ça échoue, il vide le stockage et émet `auth:logout`, et `AuthContext` redirige vers `/authentification/login`.
5. Après connexion : un utilisateur `is_admin` (rôle « admin ») est dirigé vers `/dashboard`, les autres vers `/profil`. Un non-admin qui possède au moins un code de permission peut aussi accéder au dashboard (menu filtré par permissions).
6. Déconnexion : `POST /logout/ {refresh}` (blacklist du refresh).

`is_member=false` = compte désactivé (login refusé en 403).

## Flux d'upload

Les endpoints de contenu acceptent `multipart/form-data` (et JSON). `StockageService` (`src/infrastructure/storage/`) envoie les images et vidéos sur Cloudinary et enregistre les documents (PDF, Word, PowerPoint) sur disque, dans `UPLOAD_DIR` servi sur `/media/` (en prod : volume persistant `/app/uploads`). Sans Cloudinary, tout va sur disque. Limite : 10 Mo par fichier. L'ancien fichier est supprimé quand on le remplace ou qu'on supprime le contenu.

## Flux de notifications push

1. Le front (`lib/push/*`) demande la permission, obtient un token FCM via le SDK Firebase Web (`public/firebase-config.js` + VAPID), puis `POST /push/register-token/` (anonyme, protégé optionnellement par l'en-tête `X-Push-Key` = `PUSH_PUBLIC_KEY`).
2. À chaque **création** d'Actualité, Événement, Média de galerie, Ressource, Rappel, Horaire de prière actif ou Espace de prière actif, un signal `post_save` (`api/signals.py`) envoie un message multicast à **tous** les appareils actifs. Les tokens invalides sont supprimés.
3. Le service worker (`service-worker/sw-src.js`, compilé en `public/sw.js` par next-pwa) affiche la notification en arrière-plan et ouvre l'URL au clic.

## Appel à la prière (adhan)

`lib/prayer/adhan-audio-trigger.tsx` (monté dans le layout racine) récupère `GET /api/prayer-times/current/`, compare l'heure locale aux 5 prières et joue `/audio/appel.mpga` (avec un toast si l'autoplay est bloqué). Ne fonctionne que si un onglet est ouvert.

## PWA

`next-pwa` (désactivé en dev sauf `PWA_DEV=1`), `public/manifest.json`, page hors-ligne `public/offline.html` + `app/offline`. Bandeau d'installation (`components/pwa/*`, détection navigateur Android) et tutoriel iOS (`/tutoriel/ios`).
