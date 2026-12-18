# 06 — Points faibles et pistes pour la refonte

Audit réalisé le 15/12/2026 par lecture du code Django. Chaque point indique le fichier concerné. Priorité : 🔴 critique · 🟠 important · 🟡 confort.

> **Mise à jour 15/12/2026 — back réécrit en NestJS (`Ajemiua-back-nest/`)** : corrigés A1, A2, A3, A4, A5, A7, A9, A10, B1, B2, B5, B7, ainsi que l'archivage pendant les GET, les push synchrones et les trois systèmes d'autorisation (section C). A6 partiellement (règles de mot de passe + changement obligatoire côté serveur). B3/B4 disparaissent avec Django (plus d'admin Django ni de scripts Python). Restent : B6 (taille des colonnes), A8 (JWT en localStorage, côté front), B8–B10 et les sections D/E. Détails : `docs/08-migration-nestjs.md`.

## A. Sécurité (backend)

| # | Prio | Constat | Où |
|---|---|---|---|
| A1 | 🔴 | `ArchiveViewSet` n'a **aucune** permission et `REST_FRAMEWORK` n'a pas de `DEFAULT_PERMISSION_CLASSES` ⇒ n'importe qui (anonyme) peut créer/modifier/supprimer des archives. Tout nouveau ViewSet oublié est public par défaut. | `api/views.py`, `backend/settings.py` |
| A2 | 🔴 | Actualités et rappels : écriture autorisée à **tout utilisateur connecté** (n'importe quel étudiant peut publier/supprimer une actualité, ce qui déclenche en plus une notification push à tous). Les codes `news:*`/`reminders:*` existent mais ne sont pas vérifiés côté back. | `ActualiteViewSet`, `RappelIslamiqueViewSet` |
| A3 | 🔴 | Admin par défaut `ADMIN001` / `adminpassword` créé à chaque migration s'il n'existe pas, mot de passe affiché dans les logs, `password_changed=True` (jamais forcé à changer). | `accounts/signals.py` |
| A4 | 🔴 | `SECRET_KEY` de repli codée en dur (sert aussi de clé de signature JWT) ; `ALLOWED_HOSTS='*'` par défaut. | `settings.py` |
| A5 | 🟠 | `POST /push/test/` : tout utilisateur connecté peut envoyer une notification arbitraire à tous les appareils. | `accounts/views.py` |
| A6 | 🟠 | Mot de passe par défaut unique `Etudiant123` pour tous les comptes créés, renvoyé en clair dans la réponse ; aucune politique de mot de passe (`AUTH_PASSWORD_VALIDATORS` absent). | `accounts/views.py`, `serializers.py` |
| A7 | 🟠 | Pas de limitation de débit (login, inscription anonyme aux événements, enregistrement de tokens push). | global |
| A8 | 🟠 | JWT stockés en `localStorage` (exposés au XSS). Envisager cookies httpOnly. | front `configs/config.ts` |
| A9 | 🟠 | `PUT/PATCH /user/` : le serializer laisse `matricule`, `is_member` et `password_changed` en écriture ⇒ un utilisateur peut changer son propre matricule (identifiant de connexion) ou se marquer `password_changed=true` sans changer de mot de passe. | `CustomUserSerializer` |
| A10 | 🟡 | Les ressources en `brouillon` sont visibles publiquement (aucun filtre sur `statut`). | `RessourceIslamiqueViewSet` |

## B. Bugs identifiés

| # | Constat | Où |
|---|---|---|
| B1 | `settings` non importé ⇒ `NameError` dans la branche `except Exception` de l'import Excel (masque l'erreur réelle). | `accounts/views.py` (~l. 565) |
| B2 | Regex de matricule `rf"…\\d{{3}}…"` : le double antislash en raw-string ne matche jamais ⇒ le rang repart toujours de 000 puis incrémente en boucle (O(n) requêtes). | `_generate_unique_matricule` |
| B3 | Admin Django : `role.nom` n'existe pas (champ `type`) ⇒ la liste des utilisateurs plante. | `accounts/admin.py` |
| B4 | `create_admin.py` affiche `admin.is_admin` (attribut inexistant). | script |
| B5 | Incohérence front/back : le dashboard autorise l'écriture d'événements/galerie via `events:*`/`galerie:*`, mais le back exige le rôle `admin` ⇒ un membre « bureau » voit les boutons et reçoit 403. Inverse pour les actualités (back plus permissif que le front). | `EvenementViewSet`, `GalerieMediaViewSet` vs `app/dashboard/*` |
| B6 | `CustomUser.nom`/`prenom` limités à 15 caractères ; `Actualite.titre`/`Evenement.titre` à 30 ⇒ erreurs sur des données réelles. | modèles |
| B7 | `UserRole` désynchronisée de `CustomUser.roles` (signal commenté) ; `/api/userroles/` renvoie des données fausses. | `api/models.py`, `api/signals.py` |
| B8 | Le front appelle des endpoints inexistants (`/register/`, `pending`, `approve`, `push/topics`). | `configs/config.ts`, `lib/api/*` |
| B9 | Formulaire de contact factice (aucun envoi). Statistiques de l'accueil codées en dur. | `contact-form-section.tsx`, `stats-section.tsx` |
| B10 | `--destructive` est jaune/ambre (actions de suppression peu visibles). | `globals.css` |

## C. Performance et architecture backend

- Écritures en base **pendant les GET** (archivage auto des actualités/événements, boucle Python sur tous les objets à chaque liste) ⇒ à remplacer par un filtrage par date dans la requête + commande planifiée.
- N+1 : `pdfs`, `files`, `roles`, `user` non préchargés (`prefetch_related`/`select_related` absents) ; `is_admin` recalculé par requête.
- Pas de pagination ni de filtres/recherche serveur (`django-filter` installé mais inutilisé).
- Notifications push envoyées de façon synchrone dans la requête (risque de timeouts quand le nombre d'appareils grandit) ⇒ file de tâches ou au minimum un thread.
- Trois systèmes d'autorisation parallèles (`HasPermissionCode`, `IsAppAdmin`, `IsRbacManager`) ⇒ unifier sur les codes de permission.
- Code dupliqué : validation `type_resource` identique pour actualités/événements, modèles `ActualitePDF`/`EvenementPDF`, gestion des fichiers dans chaque `perform_create/update`.
- Dépendances mortes : `dj-rest-auth`, `django-allauth`, `whitenoise` (non branché), `rest_framework.authtoken`, `REST_AUTH_SERIALIZERS`, `REST_USE_JWT`. Deux `requirements.txt` et deux `Procfile` divergents.
- Aucun test, pas de linter/formatter configuré, pas de CI.

## D. Frontend

- Next 14 / React 18 ; build qui **ignore** les erreurs TypeScript et ESLint.
- Pages monolithiques de 500–1000 lignes (dashboard members/events/news/resources, `/profil`, `/evenements`) mêlant UI, état, appels API et validation.
- Pas de couche de données (pas de cache, re-fetch à chaque montage, `usePermissions` appelé dans le layout **et** la sidebar ⇒ requêtes en double).
- Tout est rendu côté client ⇒ SEO faible sur les contenus publics (actualités, événements, ressources) sauf la page détail d'une actualité.
- Code mort : `register.tsx`, `services/members.service.ts`, `types/user.ts`, types `News`/`Event`/`IslamicResource`, `styles/globals.css` (doublon), `components/ui/use-toast.ts`, `components/theme-provider.tsx` non monté, nombreux composants shadcn inutilisés.
- Formulaires sans `react-hook-form`/`zod` (validation manuelle), messages d'erreur génériques.
- `next/image` désactivé (`unoptimized`) alors que les médias sont sur Cloudinary (qui peut fournir des transformations).
- Accessibilité : nombreux contrôles animés, contrastes vert/blanc à vérifier, pas de gestion `prefers-reduced-motion`.

## E. Design / UX

- Identité visuelle générique (cf. `05-design-actuel.md`), palette incohérente (vert de marque + gris/ambre/bleu en dur), aucune typographie arabe pour les textes religieux.
- Navigation : 7 entrées publiques + menu « Plus », pages `/student-life` et `/about` purement statiques et peu mises à jour.
- Accueil peu éditorial : pas de mise en avant du prochain événement, des horaires de prière du jour ou de la dernière ressource au-dessus de la ligne de flottaison.
- Dashboard dense, sans recherche/filtre global, sans pagination, sans état vide soigné ; page Statistiques vide.
- Pas de mode sombre fonctionnel ; `theme_color` PWA noir.

## Plan de refonte proposé (à valider avec le propriétaire)

1. ✅ (réécriture NestJS, 15/12/2026 — reste B6, pagination/filtres) **Socle back (sécurité d'abord)** : `DEFAULT_PERMISSION_CLASSES`, permissions par code sur toutes les écritures (A1, A2, A5, B5), suppression de l'admin par défaut/secret de repli (A3, A4), correctifs B1–B4, B6 ; retrait de l'archivage dans les GET ; prefetch ; pagination + filtres ; tests de base (pytest-django) sur l'auth et les permissions.
2. **Contrat API** : figer le schéma (OpenAPI drf-yasg ou drf-spectacular) et générer les types TS du front à partir de lui.
3. **Design system** : nouvelle direction visuelle (palette, typographie latine + arabe, motifs), tokens dans `globals.css`, composants de base revus, suppression des couleurs en dur.
4. **Front public** : montée de version Next/React, pages publiques en Server Components (SEO), accueil repensé (prochaine prière, prochain événement, dernières actualités).
5. **Dashboard** : découpage des pages en composants + hooks de données (TanStack Query), formulaires `react-hook-form` + `zod`, tables paginées/filtrables, page Statistiques réelle.
6. **Nettoyage** : code mort, dépendances inutilisées, `ignoreBuildErrors: false`, CI lint + typecheck + tests.
