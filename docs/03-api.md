# 03 — Référence de l'API

> **Back actuel : NestJS (`Ajemiua-back-nest/`)**, mêmes routes et mêmes champs que l'ancien back Django. Les accès ci-dessous sont ceux du back NestJS : toutes les vérifications se font par code de permission. Différences avec Django : `docs/08-migration-nestjs.md`.

Base URL : `http://localhost:8000` (local) · URL de l'API sur Coolify (prod).
Doc interactive générée : `/swagger` et `/swagger.json` (hors production).
Auth : en-tête `Authorization: Bearer <access>`. Pas de pagination (toutes les listes renvoient un tableau complet). Pas de filtres/recherche serveur sauf mention.

Légende des permissions : **Public** = sans auth · **Auth** = tout utilisateur connecté · `code` = permission `module:action` requise. Tant qu'un utilisateur n'a pas changé son mot de passe provisoire, seules `/user/`, `/user/permissions/`, `/change-password/` et `/logout/` lui répondent (403 `code: password_change_required`).

## Authentification et compte (`accounts/urls.py`, racine)

| Méthode | Route | Accès | Body → Réponse |
|---|---|---|---|
| POST | `/login/` | Public | `{matricule, password}` → profil utilisateur + `tokens{access,refresh}` (+ `password_change_required`, `message` si 1ʳᵉ connexion). 403 si `is_member=false`. |
| POST | `/token/refresh/` | Public | `{refresh}` → `{access, refresh}` (rotation) |
| POST | `/logout/` | Auth | `{refresh}` → 205 |
| GET / PUT / PATCH | `/user/` | Auth | profil courant ; seuls `nom`, `prenom`, `filiere`, `niveau`, `genre`, `telephone`, `email` (facultatif, unique) sont modifiables — réponse : id, matricule, nom, prenom, filiere, niveau (Licence 1… ou null, sur la carte de membre), genre, telephone, email, photo (URL ou null), date_joined, is_member, is_admin, password_changed, roles[{id,type,auteur_role}] |
| POST / DELETE | `/user/photo/` | Auth (mot de passe déjà changé) | POST multipart `photo` (image, 10 Mo max., sur Cloudinary si configuré) → profil ; DELETE retire la photo → profil |
| GET | `/user/permissions/` | Auth | `["news:read", ...]` |
| POST | `/change-password/` | Auth | `{old_password, new_password}` → `{message}` ; passe `password_changed=true`. Règles : 8 caractères min., pas que des chiffres, pas proche du matricule/nom. |
| POST | `/auth/admin/login/` | Public | `{matricule, password}` → `{admin, tokens}` ; refusé si pas rôle admin. (Le front utilise `/login/`.) |

### Membres (admin)

| Méthode | Route | Accès | Détails |
|---|---|---|---|
| GET | `/auth/admin/users/` | `members:read` | tous les utilisateurs (`AdminUserSerializer`), tri `-date_joined` |
| POST | `/auth/admin/users/` | `members:create` | `{nom, prenom, telephone, filiere, niveau?, genre("M"/"F"), email?, matricule?, default_password?}` → `{user, credentials{matricule,password}}` (201). `email` unique (erreur sur le champ `email`). |
| GET/PUT/PATCH/DELETE | `/auth/admin/users/<id>/` | `members:read/update/delete` | PATCH accepte `roles_ids: [id,…]` (exige aussi `roles:update`, pas sur soi-même), `is_member` pour activer/désactiver. DELETE garde le contenu du membre (actualités réattribuées à l'admin). |
| POST | `/auth/admin/users/<id>/reset-password/` | `members:update` | `{default_password?}` → `{message, credentials{matricule,password}}` : remet le mot de passe provisoire (`Etudiant123` par défaut), `password_changed=false`, ferme les sessions (jetons de rafraîchissement révoqués). Refusé sur soi-même. |
| POST / DELETE | `/auth/admin/users/<id>/photo/` | `members:update` | POST multipart `photo` → membre ; DELETE retire la photo → membre |
| POST | `/auth/admin/users/import-excel/` | `members:create` | multipart `file` `.xlsx` ou `.csv` (colonne `email` lue si présente, + `default_password`) → `{created_count, error_count, created[], errors[{row, detail}]}` |

### Push (FCM)

| Méthode | Route | Accès | Détails |
|---|---|---|---|
| POST | `/push/register-token/` | Public (+ `X-Push-Key` si `PUSH_PUBLIC_KEY` défini) | `{token}` |
| POST | `/push/unregister-token/` | idem | `{token}` → 204 |
| POST | `/push/test/` | `push:send` | `{title?, body?, url?}` → envoie à **tous** les appareils → `{success, failure, devices}` |

## Contenus (`/api/…`, router DRF : `list`, `create`, `retrieve`, `update`, `partial_update`, `destroy`)

| Ressource | Route | Lecture | Écriture | Notes |
|---|---|---|---|---|
| Actualités | `/api/actualites/` | Public (publiées) / `news:update` (brouillons compris) | `news:create/update/delete` | multipart ; `media` requis ; `statut` = `publie` (défaut) ou `brouillon` (invisible du public, pas de notification) ; `notifier=false` pour publier sans notification push ; passer de brouillon à publié envoie la notification ; PDF : `type_resource=pdf` + `fichiers_resource[]` ; lien : `type_resource=lien` + `lien_resource`. Réponse : `pdfs[{fichier_url}]`, `fichier_resource_url`, `user_display`. |
| Événements | `/api/evenements/` | Public (actifs+publics+non terminés) / `events:read` (tous) | `events:*` | multipart ; mêmes règles de ressource que les actualités ; `statut` = `brouillon`, `active`, `annule` ou `archive` (brouillon : invisible, pas de notification ; la notification part au passage à `active`) ; `places` (entier ≥ 1 ou vide = illimité), `inscriptions_ouvertes` (défaut true), `notifier`. Réponse : `inscriptions_count`, `places`, `places_restantes` (null si illimité), `inscriptions_ouvertes`. |
| Inscriptions | `/api/inscriptions-evenement/` | `events:read` (`?evenement=<id>`) | POST Public (refusé si l'événement est terminé/privé, complet ou si les inscriptions sont fermées) ; modif. `events:update`, suppr. `events:delete` | connecté : `{evenement}` ; anonyme : `{evenement, nom_complet, email, telephone?}`. |
| Mes inscriptions | `/api/inscriptions-evenement/mine/` | Auth | — | |
| Rappels islamiques | `/api/rappel-islamique/` | Public | `reminders:*` | JSON ou form. |
| Ressources | `/api/ressourceislamique/` | Public (statut `publie`) / `resources:read` (tous) | `resources:create/update/delete` | multipart ; fichiers via `fichiers[]` / `files[]` / `fichier` (remplacent tous les existants en update). La liste renvoie `files_count` ; le détail renvoie `files[{fichier_url}]` + `fichier`. |
| Galerie | `/api/galerie/` | Public (actifs) / `galerie:read` (tous) | `galerie:*` | `type=photo` + `image` ou `type=video` + `video`. |
| Horaires de prière | `/api/prayer-times/` | Public (actifs) / `prayer_times:read` | `prayer_times:*` | `GET /api/prayer-times/current/` → config active la plus récente ou `{}`. Champs en plus des 5 heures : `fajr_iqama`…`isha_iqama` et `jumua` (HH:MM ou null), `adhan_prieres` (liste des prières dont l'adhan est joué, parmi fajr, dhuhr, asr, maghrib, isha ; défaut : toutes). |
| Espaces de prière | `/api/prayer-spaces/` | Public (actifs) / `prayer_spaces:read` | `prayer_spaces:*` | JSON ; `facilities` et `images` sont des listes. |
| Archives | `/api/archives/` | `archives:read` | `archives:*` | Documents d'archive du bureau (comptes rendus, bilans) : `{titre, contenu, type}` → + `user`, `created_at`, `updated_at`. Écran `/dashboard/archives`. |
| Statistiques | `/api/dashboard-stats/` | Auth | — | `{members_active, events, resources, engagement_pct}` (engagement = inscrivants des 30 derniers jours / membres actifs). |

## RBAC (`/api/…`)

| Route | Objet |
|---|---|
| `/api/roles/` | `{id, type, auteur_role}` — lecture `roles:read`, écriture `roles:create/update/delete` (le rôle `admin` ne peut être ni supprimé ni renommé) |
| `/api/permissions/` | `{id, code, label, description, created_at, updated_at}` — `permissions:*` |
| `/api/role-permissions/` | `{id, role, permission, created_at}` — créer = attribuer, supprimer = retirer ; lecture `roles:read`, écriture `roles:update` |
| `/api/userroles/` | `{id, user, role, date_attribution}` : reflète désormais les vrais rôles des utilisateurs (GET, POST, PUT, PATCH, DELETE ; `roles:*`). Préférer `PATCH /auth/admin/users/<id>/ {roles_ids}` |

## Paramètres, adhésions, billets, journal (back NestJS seulement)

| Méthode | URL | Permission | Détail |
|---|---|---|---|
| GET | `/api/parametres/publics/` | public | coordonnées de l'association, `adhesions_ouvertes`, et pour la carte de membre `nom_president` (signature) et `annee_universitaire` |
| GET, PATCH | `/api/parametres/` | `settings:read`, `settings:update` | tous les réglages (voir `lib/api/parametres.ts`) |
| POST | `/api/parametres/deconnecter-tous/` | `settings:update` | révoque tous les refresh tokens → `{message, sessions}` |
| POST | `/api/adhesions/` | public (10/min) | `{nom, prenom, telephone, email?, filiere, niveau?, genre, consentement: true}` → `{statut, message, credentials?}` ; `credentials` seulement si `validation_demandes` est désactivé |
| GET | `/api/adhesions/?statut=` | `members:read` | liste des demandes |
| POST | `/api/adhesions/<id>/valider/` | `members:create` | crée le compte → `{demande, credentials}` |
| POST | `/api/adhesions/<id>/refuser/` | `members:create` | `{motif?}` |
| POST | `/api/inscriptions-evenement/pointer/` | `events:update` | `{code, evenement?}` → `{deja_pointe, inscription}`. `code` = code du billet, ou matricule lu sur le QR de la carte de membre : `evenement` est alors obligatoire (400 sinon) et le membre doit y être inscrit (404 sinon) |
| PATCH | `/api/inscriptions-evenement/<id>/presence/` | `events:update` | `{presence: "present" \| "absent" \| null}` |
| GET | `/api/journal/?page=&module=` | `journal:read` | `{total, page, pages, resultats}`, 30 par page |

Les inscriptions renvoient `code` (billet), `presence` et `pointe_le`. Les actualités et événements acceptent `programme_le` (vide = tout de suite) et `notifier`.

## Fonctions de la maquette (24/12/2026, back NestJS)

| Ressource | Ajout |
|---|---|
| Événements | Champs `mode_inscription` (`inscription` \| `libre` : entrée libre, l'inscription renvoie 400), `ouverture_inscriptions` (ISO ; avant cette date l'inscription renvoie 400 « Les inscriptions ouvrent le… », le site affiche « Bientôt »), `intervenant` (100 car.). |
| Actualités | `duree` accepte aussi `1 mois` (liste fermée : `jamais`, `24h`, `7 jours`, `14 jours`, `1 mois`). `type` sert de catégorie (Annonce, Solidarité, Pratique, Vie associative). `notifiee_le` (dernier envoi). `POST /api/actualites/<id>/notifier/` (`news:update`) renvoie la notification d'une actualité en ligne (400 sinon). |
| Rappels (`/api/rappel-islamique/`) | `titre`, `date_prevue` (YYYY-MM-DD, un seul rappel par jour, sinon 400 sur `date_prevue`), `heure_notification` (HH:MM, vide = heure des paramètres). Le rappel du jour envoyé est celui daté du jour, sinon un rappel sans date à tour de rôle. Un rappel daté d'un autre jour ne part pas à la création. |
| Horaires de prière | `methode_calcul` (`mwl` \| `egypte` \| `umm_al_qura`) : méthode utilisée par le bouton « Calculer les heures » du bureau (calcul fait dans le navigateur). |
| Signalements d'espaces | `POST /api/signalements-espaces/` public (5/min) : `nom`*, `campus`, `lieu`*, `details`, `contact`. `GET` et `PATCH <id>/` (`statut` : `nouveau` \| `traite`) avec `prayer_spaces:create`, `DELETE <id>/` avec `prayer_spaces:delete`. |
| Galerie | `categorie`, `album` (nom commun, regroupe les médias), `date_prise`, `duree` (secondes, vidéo), `a_la_une`. |
| Ressources | `telechargements` (lecture). `POST /api/ressourceislamique/<id>/telechargement/` public (30/min) : +1, ressource publiée seulement (404 sinon). |
| Rôles | `description` (255 car.) à la création et à la modification. |

Migrations correspondantes : `20261224100000` à `20261224100700` (ajouts de colonnes et une table, rien de supprimé).

## Endpoints référencés par le front mais inexistants côté back

`/register/`, `/auth/admin/users/pending/`, `/auth/admin/users/approved/`, `/auth/admin/users/<id>/approve|disapprove`, `/push/topics/subscribe|unsubscribe/` (vestiges dans `configs/config.ts`, `lib/api/auth.ts`, `lib/api/admin.ts`).

## Exemples

```bash
# Connexion
curl -X POST $API/login/ -H 'Content-Type: application/json' -d '{"matricule":"ADMIN001","password":"<mot de passe>"}'

# Créer une actualité avec PDF
curl -X POST $API/api/actualites/ -H "Authorization: Bearer $TOKEN" \
  -F titre="Conférence" -F contenu="..." -F date=2026-12-20 -F type=annonce -F duree=jamais \
  -F media=@affiche.jpg -F type_resource=pdf -F fichiers_resource=@programme.pdf
```

Collection Postman : `Ajemiua-back/POSTMAN_COLLECTION.json` (+ `POSTMAN_GUIDE.md`, partiellement obsolète).
