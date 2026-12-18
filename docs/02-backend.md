# 02 — Backend (Django / DRF)

> Ce document décrit l'ancien back Django. Les paramètres, adhésions, billets, journal et mises en ligne programmées n'existent que dans le back NestJS : voir `08-migration-nestjs.md`.

> ⚠️ Ce document décrit l'**ancien** back Django (`Ajemiua-back/`). Le back actuel est la réécriture NestJS (`Ajemiua-back-nest/`) : mêmes modèles, mais tables renommées aux conventions Nest (voir `prisma/schema.prisma`), et permissions, signaux et scripts ont changé. Lire `docs/08-migration-nestjs.md`. Les sections « Modèles » et « Règles métier » ci-dessous restent valables. Champs ajoutés depuis (e-mail et photo des membres, brouillons, places, iqama/adhan) : `docs/08-migration-nestjs.md` § « Fonctions ajoutées ».

Stack : Django 5.2.8, djangorestframework 3.16, SimpleJWT 5.5 (+ blacklist), drf-yasg (Swagger), django-cors-headers, django-cloudinary-storage, firebase-admin 6.5, pandas (import Excel/CSV), whitenoise (installé mais **non branché** dans `MIDDLEWARE`), gunicorn. `dj-rest-auth` / `django-allauth` sont dans `requirements.txt` mais **pas utilisés** (pas dans `INSTALLED_APPS`).

Code source : `Ajemiua-back/src/`. Deux apps :

- `accounts` : utilisateur, authentification, gestion des membres, FCM.
- `api` : contenus, RBAC (rôles/permissions), statistiques.

## Modèles

### accounts

| Modèle | Champs clés | Remarques |
|---|---|---|
| `CustomUser` (AUTH_USER_MODEL) | `matricule` (USERNAME_FIELD, unique, max 15), `telephone` (unique), `nom`, `prenom` (max 15 !), `filiere`, `genre` (`M`/`F`), `is_member` (actif), `password_changed`, `roles` M2M → `api.Role` | Pas de `username`. Champs `email`, `first_name`, `last_name` hérités d'`AbstractUser` mais inutilisés. |
| `FcmDevice` | `user` (nullable), `token` (unique), `is_active` | Les tokens sont enregistrés anonymement. |
| `UsedMatricule` | `matricule` (unique) | Historique pour ne jamais réattribuer un matricule supprimé. Rempli par signal `post_save`. |

### api

| Modèle | Champs clés | Règles / remarques |
|---|---|---|
| `Role` | `type` (unique, max 20), `auteur_role` FK user | Rôles par défaut : `étudiant`, `admin`, `bureau`, `moderateur`. |
| `UserRole` | `user`, `role`, `date_attribution` | **Doublon** de la M2M `CustomUser.roles` ; non synchronisé (signal commenté). Ne pas utiliser pour les contrôles. |
| `Permission` | `code` (unique, ex. `news:create`), `label`, `description` | Créées automatiquement par `post_migrate`. |
| `RolePermission` | `role`, `permission` | unique ensemble. |
| `Actualite` | `titre` (max 30), `contenu`, `media` (image **requise**), `date`, `type`, `duree` (`jamais`/`24h`/`7 jours`/`14 jours`), `archived`, `type_resource` (`lien`/`pdf`), `lien_resource`, `fichier_resource`, `user` | Archivage automatique quand `created_at + duree` est dépassé (fait **pendant le GET** de la liste). PDF multiples via `ActualitePDF`. |
| `ActualitePDF` | `actualite` FK (`pdfs`), `fichier` | Remplacés en bloc à la mise à jour. |
| `Evenement` | `titre` (max 30), `description`, `date`, `date_debut`, `date_fin`, `timezone`, `media`, `type`, `type_resource`/`lien_resource`/`fichier_resource`, `statut` (`active`/`archive`), `visibilite` (`public`/…), `published_at`, `lieu_nom`, `lieu_adresse`, `lieu_lat`, `lieu_lng`, `user` | Passe automatiquement en `archive` quand la fin est passée (pendant le GET). Les non-admins ne voient que `active` + `public`. Annoté `inscriptions_count`. |
| `EvenementPDF` | `evenement` FK (`pdfs`), `fichier` | |
| `InscriptionEvenement` | `evenement` FK (`inscriptions`), `user` (nullable), `nom_complet`, `email`, `telephone`, `statut` (`confirmee`) | Connecté : uniquement `evenement` (unique par user). Anonyme : `nom_complet` + `email` requis (unique par email). |
| `RappelIslamique` | `contenu_arabe`, `traduction`, `type`, `rapporter_par`, `source`, `user` | Affiché sur l'accueil. |
| `RessourceIslamique` | `titre`, `description`, `contenu`, `type` (`article`/`pdf`/`video`/`audio`), `categorie` (`tajwid`/`fiqh`/`aqida`/`hadith`/`coran`/`general`), `url`, `image_couverture`, `auteur_nom`, `date_publication`, `duree_secondes`, `statut` (`brouillon`/`publie`/`archive`), `is_featured`, `user` | `url` **ou** au moins un fichier requis. Extensions : pdf→.pdf/.docx/.pptx, audio→.mp3, video→.mp4. Le statut **n'est pas filtré** côté API (les brouillons sont publics). |
| `RessourceIslamiqueFile` | `resource` FK (`files`), `fichier`, `label`, `mime_type` | |
| `Archive` | `titre`, `contenu`, `type`, `user` (déclaré 2 fois) | Héritage, non utilisé par le front. |
| `GalerieMedia` | `titre`, `description`, `type` (`photo`/`video`), `image`, `video`, `is_active`, `user` | photo ⇒ image seule ; video ⇒ vidéo seule. |
| `PrayerTimeConfig` | `city`, `country`, `timezone` (déf. Abidjan), `effective_date`, `fajr`/`dhuhr`/`asr`/`maghrib`/`isha` (`HH:MM` en texte), `is_active` | `current` = config active la plus récente. Saisie manuelle (pas de calcul astronomique). |
| `PrayerSpace` | `name`, `campus`, `location`, `description`, `capacity`, `latitude`, `longitude`, `map_url`, `facilities` (JSON liste), `images` (JSON liste d'URL), `is_active`, `user` | |

## RBAC

Trois mécanismes coexistent (à unifier lors de la refonte) :

1. **`HasPermissionCode("module:action")`** (`accounts/permissions.py`) — vrai si superuser/staff, ou si un des rôles de l'utilisateur a la permission. Utilisé pour : ressources, horaires, espaces de prière, liste/création de membres.
2. **`IsAppAdmin`** / `_is_admin_user` (`api/views.py`) — rôle `admin` (ou staff/superuser). Utilisé pour : écriture des événements, galerie, lecture des inscriptions.
3. **`IsRbacManager`** — rôles `admin`, `bureau`, `moderateur`, `president`. Utilisé pour : rôles, permissions, role-permissions, userroles, détail/modif/suppression de membre, import.

Et certains endpoints n'exigent que `IsAuthenticated` (actualités, rappels en écriture, stats) ou rien du tout (archives). Voir `docs/06-points-faibles.md`.

Modules de permissions créés par `post_migrate` (× `read`/`create`/`update`/`delete`) : `members`, `roles`, `permissions`, `news`, `events`, `galerie`, `resources`, `reminders`, `archives`, `prayer_times`, `prayer_spaces`. Le rôle `admin` reçoit toutes les permissions.

`GET /user/permissions/` renvoie la liste des codes de l'utilisateur ; le front s'en sert pour afficher/masquer menus et boutons.

## Signaux

- `accounts/signals.py`
  - `post_save(CustomUser)` : enregistre le matricule dans `UsedMatricule`, ajoute le rôle `étudiant`.
  - `post_migrate` : crée les rôles par défaut, les 44 permissions, les lie au rôle admin, et crée **l'admin par défaut `ADMIN001` / `adminpassword`** s'il n'existe pas.
- `api/signals.py`
  - `post_save` (création) → push FCM broadcast pour Actualite, Evenement, GalerieMedia, RessourceIslamique, RappelIslamique, PrayerTimeConfig (si actif), PrayerSpace (si actif).
  - `pre_save` / `post_delete` → suppression des fichiers Cloudinary obsolètes.

## Règles métier notables

- Génération de matricule : `AdminUserListAPIView._generate_unique_matricule` (préfixe filière 3 lettres, rang 000–999 par filière et par année, collisions gérées par boucle + `UsedMatricule`).
- Import membres : `.xlsx/.xls/.csv` (séparateur auto), colonnes requises `nom`, `prenom`, `telephone` ; optionnelles `matricule`, `filiere`, `genre`. Retourne `created[]` (avec identifiants) et `errors[]` par ligne.
- Le compte `ADMIN001` ne peut pas changer de rôles via l'API.

## Scripts (racine `Ajemiua-back/`)

- `check_admin.py` : vérifie/répare l'admin `ADMIN001`.
- `create_admin.py` : création interactive d'un admin (référence `admin.is_admin`, attribut inexistant sur le modèle → plantage à l'affichage).
- `sync_userroles.py` : recopie `CustomUser.roles` vers la table `UserRole`.

## Admin Django

`/admin/` : seul `CustomUser` est enregistré, et `get_roles` utilise `role.nom` (champ inexistant → erreur sur la liste). Le dashboard Next.js est l'interface d'administration réelle.
