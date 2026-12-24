# 08 — Back NestJS : migration depuis Django

Depuis le 15/12/2026, le back est réécrit en NestJS dans `Ajemiua-back-nest/`. Le 18/12/2026, il a été refait sur le modèle des autres projets de l'équipe (primadi-api, Kds-fils) : **NestJS 11 + Prisma 7 + PostgreSQL**, avec un schéma de base aux conventions Nest. Le back Django (`Ajemiua-back/`) est conservé intact pour un retour arrière ; il n'est plus à faire évoluer. La version TypeORM précédente est sauvegardée hors du dépôt (`Documents/ajemiua-redesign-sauvegardes/Ajemiua-back-nest-2026-12-18`).

## Architecture (même organisation que primadi-api)

| Dossier | Contenu |
|---|---|
| `src/config/` | `yml/default.yml`, `dev.yml`, `prod.yml` (valeurs `${VARIABLE}` lues dans `.env`) et `AppConfig`, la configuration typée injectée partout |
| `src/core/` | `PrismaService` (adaptateur `@prisma/adapter-pg`), journalisation, contexte de requête, log HTTP |
| `src/shared/` | décorateurs `@Public()`, `@Permissions()`, `@CurrentUser()`, `@AvantChangementMotDePasse()` ; `PermissionCodes` ; règles de validation (`validation/regles.ts`) ; `ErreursApiFilter` ; utilitaires (ids, dates) |
| `src/infrastructure/` | `StockageService` (images et vidéos sur Cloudinary, documents sur disque), `PushService` (Firebase) |
| `src/auth/` | connexion, jetons, stratégie Passport JWT, gardes `JwtAuthGuard` puis `PermissionsGuard` (globales) |
| `src/resources/<ressource>/` | `dto/`, service, contrôleur, module : membres, roles, actualites, evenements, galerie, ressources, rappels, priere, archives, statistiques, push ; `commun/` pour les pièces jointes et l'état des contenus |
| `src/scripts/` | `create-admin`, `seed` |
| `prisma/` | `schema.prisma` (conventions Nest : tables au pluriel en snake_case, ids `Int`) et `migrations/` |

## Principes

- **Nouveau schéma, aux conventions Nest** (décision du 18/12/2026 : on ne copie pas les tables propres à Django) : tables au pluriel en snake_case (`utilisateurs`, `utilisateur_roles`, `actualites`, `evenements`, `inscriptions_evenement`, `ressources_islamiques`, `horaires_priere`…), ids `Int`, `created_at` / `updated_at` partout. Supprimés : colonnes Django (`is_staff`, `is_superuser`, `first_name`, `last_name`, `email`), table doublon `api_userrole`, tables SimpleJWT (remplacées par `jetons_rafraichissement`). Migration initiale : `prisma/migrations/20261218120000_init` (avec les deux index uniques partiels des inscriptions et le CHECK de capacité).
- **Pas de reprise de données** : l'ancienne base Django n'a jamais servi en production ; la base Nest part de zéro (`pnpm run db:deploy`, puis `pnpm run create-admin`).
- **Mots de passe** : bcrypt (comme primadi), `src/auth/mot-de-passe.ts`.
- **Jetons** : JWT HS256 avec les claims lus par le front (`token_type`, `jti`, `user_id`, `iat`, `exp`) ; les jetons de rafraîchissement sont enregistrés dans `jetons_rafraichissement` (rotation, révocation à la déconnexion).
- **Mêmes routes, mêmes champs, même format d'erreur** (`{"detail": "..."}` ou `{"champ": ["..."]}`). JSON et `multipart/form-data` sont acceptés partout. Les slashs finaux sont facultatifs. Validation par DTO (`class-validator`) avec les messages DRF en français ; toutes les erreurs de champs d'un formulaire sont renvoyées d'un coup, y compris un fichier obligatoire manquant.
- **Fichiers** : images et vidéos sur Cloudinary (`media/<dossier>/<nom>`) ; documents (PDF, Word, PowerPoint) sur disque dans `UPLOAD_DIR`, servis sur `/media/` (en prod : volume persistant sur `/app/uploads`). Sans Cloudinary, tout va sur disque.
- **PostgreSQL partout** : la base SQLite locale de la version précédente a disparu ; en local il faut un PostgreSQL (ou une base de dev distante).
- **Vérifications** : `pnpm run typecheck` et `pnpm run lint` propres ; `pnpm test` (14 scénarios, base temporaire créée puis supprimée) ; parcours du front dans un navigateur (20 pages, création de membre, erreurs de champs, jeton expiré → rafraîchi).

## Autorisations : un seul mécanisme

Toutes les routes exigent un utilisateur connecté, sauf celles marquées `@Public()` (gardes globales `src/auth/guards/`). Les écritures sont contrôlées **uniquement par codes de permission** via `@Permissions(PermissionCodes.<module>.<action>)` ; `IsAppAdmin` et `IsRbacManager` (liste de rôles codée en dur) ont disparu.

| Ressource | Lecture | Écriture | Avant (Django) |
|---|---|---|---|
| Actualités | Public | `news:create/update/delete` | tout connecté |
| Rappels | Public | `reminders:*` | tout connecté |
| Événements | Public (actifs + publics) ; tout si `events:read` | `events:*` | rôle admin |
| Inscriptions | liste/détail `events:read` ; `mine` connecté ; POST public | `events:update/delete` | rôle admin |
| Galerie | Public (actifs) ; tout si `galerie:read` | `galerie:*` | rôle admin |
| Ressources | Public (**publiées seulement**) ; tout si `resources:read` | `resources:*` | idem (brouillons publics) |
| Horaires / espaces de prière | Public (actifs) ; tout si `prayer_times:read` / `prayer_spaces:read` | `prayer_times:*` / `prayer_spaces:*` | idem (lecture complète = rôle admin) |
| Archives | `archives:read` | `archives:*` | **public, sans aucun contrôle** |
| Membres | `members:read` | `members:create/update/delete` (import : `members:create`) | détail/modif/suppression/import : rôles admin/bureau/moderateur/president |
| Rôles, `userroles` | `roles:read` | `roles:create/update/delete` | rôles admin/bureau/moderateur/president |
| Permissions | `permissions:read` | `permissions:*` | idem |
| Rôle ↔ permission | `roles:read` | `roles:update` | idem |
| `POST /push/test/` | — | `push:send` (nouvelle permission, donnée au rôle admin) | tout connecté |
| Statistiques | connecté | — | connecté |

⚠️ Conséquence : un membre « bureau » ou « moderateur » n'a plus d'accès implicite. Il faut lui donner les permissions voulues depuis le dashboard (Rôles → permissions). Le rôle `admin` a toutes les permissions (ajoutées automatiquement au démarrage).

## Failles et bugs corrigés

| Réf. (`06-points-faibles.md`) | Correction |
|---|---|
| A1 | `/api/archives/` protégée ; garde globale « connecté par défaut ». |
| A2 | Actualités et rappels contrôlés par `news:*` / `reminders:*`. |
| A3 | Plus d'admin créé automatiquement. `pnpm run create-admin` crée/réinitialise un admin (mot de passe saisi au clavier). |
| A4 | Plus de clé de repli : en production, l'API refuse de démarrer sans `JWT_SECRET` (≥ 32 caractères) ni `DATABASE_URL`. CORS : liste `CORS_ORIGINS` en prod. |
| A5 | `/push/test/` réservé à `push:send`. |
| A6 (partiel) | Nouveau mot de passe : 8 caractères min., pas entièrement numérique, pas trop proche du matricule/nom, pas dans une liste de mots de passe courants. **Changement obligatoire côté serveur** : tant que `password_changed=false`, seules `/user/`, `/user/permissions/`, `/change-password/` et `/logout/` répondent (403 `{"code":"password_change_required"}` ailleurs). Le mot de passe provisoire reste configurable (`DEFAULT_MEMBER_PASSWORD`). |
| A7 | Limitation de débit : 10/min sur login, admin login et changement de mot de passe ; 10/min sur les inscriptions aux événements ; 20/min sur l'enregistrement des jetons push ; 300/min globalement. |
| A9 | `PUT/PATCH /user/` : seuls `nom`, `prenom`, `filiere`, `genre`, `telephone` sont modifiables. |
| A10 | Brouillons/archives de la bibliothèque invisibles du public. |
| B1, B2 | Import et génération de matricule réécrits (rang = plus grand rang existant + 1, matricules supprimés jamais réattribués). Format depuis le 23/12/2026 : `AJM-IUA-26-0315` pour tous, sans lettres de filière ; le réglage « Préfixe du matricule » et la colonne `parametres.prefixe_matricule` sont supprimés (migration `20261223090000_retrait_prefixe_matricule`). |
| B5 | Événements/galerie alignés sur les codes `events:*` / `galerie:*` que vérifie déjà le front. |
| B7 | `/api/userroles/` lit et écrit les vraies attributions (`CustomUser.roles`) au lieu de la table désynchronisée. |
| — | Escalade de privilèges : modifier `roles_ids` d'un membre exige aussi `roles:update`, et personne ne peut modifier ses propres rôles ni se désactiver/supprimer. Le rôle `admin` ne peut être ni supprimé, ni renommé, ni privé de permissions. |
| — | Supprimer un membre ne supprime plus en cascade ses actualités/événements (Django le faisait) : les actualités passent à l'admin qui supprime, le reste perd juste son auteur (`ON DELETE SET NULL`). |
| — | Les dates/heures sans fuseau envoyées par le dashboard (`date_debut`, `date_fin`…) sont lues dans le fuseau `timezone` de l'événement, sinon `APP_TIMEZONE` (Africa/Abidjan). Django les lisait en America/Chicago (TIME_ZONE absent), d'où 6 h de décalage. Les dates sont renvoyées en UTC (`…Z`). |
| C | Plus d'écriture en base pendant les GET : l'état archivé est calculé à la volée et une tâche de fond le persiste toutes les 10 min. Notifications push envoyées en arrière-plan (plus de blocage de la requête), par paquets de 500. |
| — | Inscription refusée (400) sur un événement archivé, privé ou terminé ; doublon d'e-mail insensible à la casse. |

## Différences de comportement à connaître

- Import de membres : `.xlsx` et `.csv` seulement (l'ancien `.xls` est refusé avec un message clair). Les numéros de ligne d'erreur correspondent aux lignes du fichier.
- `POST /login/` en échec : `{"detail": "...", "non_field_errors": ["..."]}` (le front lit `detail`).
- Jeton invalide/expiré : 401 `{"detail": "Le jeton est invalide ou expiré."}`, même sur une route publique (comme DRF), pour que le front rafraîchisse son jeton.
- Les notifications de nouvelles ressources ne partent que si la ressource est publiée.
- Couverture : toutes les routes de Django sont reprises (tous les chemins de `03-api.md` existent, vérifié sur la liste des routes NestJS), plus `GET /health`. `GET /api/` renvoie la liste des ressources comme la racine DRF.
- Non repris volontairement : l'admin Django (`/admin/`, le dashboard Next.js le remplace), `/redoc/` (Swagger reste sur `/swagger` et `/swagger.json`), l'interface navigable DRF, les suffixes `.json` des routes DRF, et les scripts Python `check_admin.py` / `create_admin.py` / `sync_userroles.py` (remplacés par `pnpm run create-admin` ; la table `UserRole` n'a plus besoin d'être synchronisée).

## Fonctions ajoutées après la migration (18/12/2026)

Migration `prisma/migrations/20261218160000_fonctions_bureau` (ajouts de colonnes uniquement, rien de supprimé) :

- **Membres** : `email` (facultatif, unique) et `photo` sur `utilisateurs` ; photo via `/user/photo/` et `/auth/admin/users/<id>/photo/` (images sur Cloudinary si configuré) ; réinitialisation du mot de passe par le bureau : `POST /auth/admin/users/<id>/reset-password/` (`members:update`, sessions fermées).
- **Brouillons** : `actualites.statut` (`brouillon` / `publie`) et `evenements.statut = brouillon`. Un brouillon est invisible du public et ne déclenche pas de notification ; la notification part à la publication. `notifier=false` permet de publier sans notification.
- **Places** : `evenements.places` (null = illimité, contrainte `> 0`) et `evenements.inscriptions_ouvertes` ; l'inscription est refusée quand l'événement est complet ou fermé. L'API renvoie `places_restantes`.
- **Prière** : `horaires_priere.<priere>_iqama`, `jumua` et `adhan_prieres` (prières dont l'adhan est joué).
- **Archives** : l'écran `/dashboard/archives` utilise enfin `/api/archives/` (réponses avec `created_at` / `updated_at`).

Deuxième lot (18/12/2026) :

- **Paramètres** (`resources/parametres`, une seule ligne en base, cache de 5 s) : coordonnées, adhésions, notifications, année, sécurité. `alerte_connexion` est enregistré mais sans effet : aucun envoi d'e-mail n'existe.
- **Demandes d'adhésion** (`resources/adhesions`).
- **Billets et présences** : `code` unique par inscription, pointage.
- **Journal** (`resources/journal`) : un intercepteur global note chaque écriture réussie protégée par une permission ; `@ActionJournal('nom')` précise l'action.
- **Planificateur** (`resources/publication`) : chaque minute, annonce les contenus programmés, rappelle les événements 1 h avant aux membres inscrits, envoie le rappel du jour. Prévu pour **une seule instance** du back.
- **Blocage** après `tentatives_max` échecs (429) ; réinitialiser le mot de passe débloque le compte.
- « Déconnecter tout le monde » révoque les refresh tokens : une page ouverte reste active jusqu'à la fin de son jeton d'accès (15 min).
- Migration : `20261218170000_adhesions_billets_journal` (ajouts seulement).

Tests : 21 scénarios de bout en bout.

## Hébergement

La cible est **Coolify** (et non plus Railway) : image Docker multi-étapes sur le modèle de primadi-api (`Ajemiua-back-nest/Dockerfile`, port 8000), sonde `GET /health` (vérifie aussi la base), base PostgreSQL Coolify alimentée par `pg_dump`/`pg_restore` depuis Railway. Les migrations ne sont jamais lancées au démarrage (`RUN_MIGRATIONS=false`). Pas-à-pas : `Ajemiua-back-nest/README.md` § « Mise en production ».

## Reste à faire

- B6 : `nom`/`prenom` limités à 15 caractères et `titre` (actualités/événements) à 30 — c'est la taille des colonnes en base ; l'agrandir demande une migration SQL (`ALTER TABLE … TYPE varchar(…)`) puis la mise à jour des limites dans le code.
- Pagination / filtres serveur (le front attend aujourd'hui des tableaux complets).
- Nettoyer le front des endpoints inexistants (B8) et générer ses types depuis `/swagger.json`.
- Tests : `test/e2e.test.mjs` couvre auth, permissions, failles, contenus, import et fonctions du bureau (21 scénarios). À étendre au fil des évolutions.
