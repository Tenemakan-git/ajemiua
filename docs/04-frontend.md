# 04 — Frontend (Next.js)

Stack : Next.js **14.2** (App Router), React 18, TypeScript (strict mais erreurs ignorées au build), Tailwind CSS **v4** (`@tailwindcss/postcss`, tokens dans `app/globals.css`), shadcn/ui style « new-york » (Radix), `lucide-react`, `framer-motion`, `react-hook-form` + `zod` (peu utilisés), `recharts`, `leaflet`/`react-leaflet` (carte de sélection de lieu), `jspdf` + `jspdf-autotable` (export PDF de la liste des membres), `firebase` (push), `next-pwa`, polices **Geist** Sans/Mono, `@vercel/analytics`. Gestionnaire de paquets : **pnpm**. Nom du package hérité de v0 : `my-v0-project`.

## Routes (`app/`)

### Public (Header + sections + Footer)

| Route | Fichier | Contenu | Données |
|---|---|---|---|
| `/` | `app/page.tsx` + `components/accueil/*` | héros, horaires du jour (`site/jour-en-prieres`), qui sommes-nous, mot du président, rappel du jour (livre ouvert), agenda, actualités, aperçu galerie, bibliothèque, application, bandeau « Rejoindre » | événements, actualités, rappels, galerie, ressources, horaires (API) ; chiffres du héros **codés en dur** |
| `/actualites` | `app/actualites/page.tsx` | liste filtrable d'actualités (`NewsCard`) | `api.actualites.lister` |
| `/actualites/[id]` | composant **serveur** | détail d'une actualité + `generateMetadata` | fetch direct, `revalidate: 60` |
| `/evenements` | `app/evenements/page.tsx` + `components/evenements/*` | prochain événement (compte à rebours, `.ics`, partage), recherche, filtres lieu/type, onglets à venir/passés, agenda par mois, retour en images, supports ; fenêtres `Inscription` (connecté ou anonyme) et `Details` ; `#evt-<id>` ouvre l'événement | événements, mes inscriptions |
| `/galerie` | `app/galerie/page.tsx` + `components/galerie/*` | bandeau mosaïque, filtres collants (tout/photos/vidéos, recherche, tri), à la une, mosaïque, `Visionneuse` plein écran ; `#media-<id>` ouvre la photo | galerie |
| `/resources` | `app/resources/page.tsx` + `components/ressources/bibliotheque.tsx` | sans héros : recherche, 6 thèmes, étagère, catalogue « Les plus lus » (ordre : mises en avant puis récentes, **pas de compteur de lectures dans l'API**), « Proposer une ressource » ; `?categorie=` | ressources (PDF publiés uniquement) |
| `/prayer-spaces` | `app/prayer-spaces/page.tsx` + `components/prieres/*` | sans héros : horaires du jour, boussole de la Qibla (cap calculé), espaces filtrables par campus avec itinéraire, bonnes pratiques | prayer-times/current, prayer-spaces |
| `/about` | `app/about/page.tsx` | bandeau photo, mission, valeurs, histoire, bureau (`BUREAU` dans `lib/site.ts`, **noms à compléter**) | — |
| `/contact` | `app/contact/page.tsx` + `components/contact/formulaire.tsx` | canaux, formulaire qui **ouvre la messagerie du visiteur** (`mailto:`, pas d'API d'envoi), permanences, réseaux | — |
| `/student-life` | sections student-life-hero / academic-support / mentorship / study-groups | **statique** (non lié dans le header, seulement footer + liens rapides) | — |
| `/activities` | redirection → `/evenements` | | |
| `/tutoriel/ios` | tutoriel d'installation PWA sur iOS (images `public/images/tuto/`) | | |
| `/offline` | page hors-ligne | | |

### Authentification

| Route | Notes |
|---|---|
| `/authentification/login` | rend `app/authentification/login.tsx` (matricule + mot de passe, afficher/masquer). Après connexion (`AuthContext.login` → `destinationApresConnexion`, `lib/api/membre.ts`) : change-password si `password_changed=false`, sinon `/dashboard` pour un admin ou qui a au moins une permission, sinon `/profil`. Déjà connecté : redirection directe. |
| `/authentification/adhesion` | « Devenir membre » : demande d'adhésion, ou message si le bureau a fermé les adhésions |
| `/authentification/register` | redirige vers `/authentification/adhesion` (`register.tsx` est du code mort) |
| `/authentification/change-password` | changement forcé à la 1ʳᵉ connexion (demande aussi le mot de passe reçu, par défaut `Etudiant123`, exigé par l'API). Formulaire partagé `components/back-office/connexion/formulaire-mot-de-passe.tsx`, qui affiche les règles de l'API (`passwordProblems`) cochées pendant la saisie |

### Espace membre

Mon espace, pour tout membre connecté. `app/profil/layout.tsx` → `CoqueMembre` (`components/back-office/membre/coque-membre.tsx`) : garde (login, puis change-password), bandeau vert + onglets sur ordinateur, en-tête clair + bouton « Ma carte » dans l'en-tête et barre de navigation fixée en bas sur téléphone (Accueil, Événements, Prière → `/prayer-spaces`, Ressources → `/resources`, Profil), lien « Espace bureau » si admin ou au moins une permission. `useEspaceMembre()` donne `user` et `estBureau` aux pages.

| Route | Contenu |
|---|---|
| `/profil` | prochaines inscriptions (bouton « Mon billet »), « Nouveau depuis ta dernière visite » (dernière actualité, ressource et médias de la galerie ; visite précédente gardée dans le navigateur), prochaine prière / prières du jour, rappel du jour, contact du bureau |
| `/profil/carte` | carte de membre (`components/back-office/membre/carte-membre.tsx`, format carte bancaire) : onglet AJEMIUA, logo, drapeau, matricule, photo en arche, prénom, nom, sexe, filière, niveau, date d'adhésion, QR code du matricule (pointage à l'entrée), président et année universitaire (paramètres publics), téléphone. « Télécharger la carte » ouvre l'impression limitée à la carte (enregistrer en PDF) |
| `/profil/evenements` | mes inscriptions À venir / Passés (`useMesInscriptions`). Pas d'annulation par le membre (l'API la réserve au bureau) : renvoi vers `/contact` |
| `/profil/infos` | nom, prénom, téléphone modifiables (`api.auth.modifierProfil` → `PATCH /user/`) ; matricule, filière, genre en lecture seule ; lien « Voir ma carte de membre » ; mot de passe ; notifications push de l'appareil (`fcm_token`) |

**Écrans de la maquette ajoutés le 24/12/2026** :
- Événements (site) : états « Entrée libre » et « Bientôt » (`inscriptionImpossible` dans `lib/evenements.ts`), intervenant sur la carte, le détail et l'événement à la une, recherche par intervenant. Bureau : onglets À venir / Passés / Brouillons / Archivés, type en étiquette. Le formulaire d'événement ne propose pas encore ces champs (choix A ou D de la maquette en attente).
- Actualités (bureau) : « Catégorie » (Annonce, Solidarité, Pratique, Vie associative), durées Toujours / 1 semaine / 1 mois, bloc « Envoyer une notification aux membres » (renvoi possible).
- Rappels (bureau) : onglets Calendrier / À tour de rôle / Passés, « Ajouter un jour », champs Titre, Afficher le, Heure de la notification. L'accueil et Mon espace prennent le rappel daté du jour (`rappelPour`).
- Prière (bureau) : méthode de calcul et bouton « Calculer les heures » (`calculerHoraires` dans `lib/prayer/horaires.ts`), bandeau des signalements reçus. Site : « Signaler un espace » ouvre un formulaire (`components/prieres/signaler-espace.tsx`).
- Galerie : catégories en filtres, album à la une, section « Les albums », statistiques (photos, vidéos, albums, premier album), durée des vidéos (lue par le navigateur à l'envoi). Bureau : catégorie, date, album (= titre commun à l'envoi), « Mettre à la une ».
- Ressources : filtres par format, tri « Plus téléchargés », nombre de téléchargements (compté à l'ouverture). Bureau : colonne Téléchargements.
- Membres : « Changer le rôle… » sur la sélection (remplace les rôles). Rôles : description. Archives : nombres dans les onglets.
- Connexion : « Rester connecté sur cet appareil » ; décoché, la session est en `sessionStorage` (`lib/api/jetons.ts`).


Absents faute d'API : photo du membre, QR code / billet, présence aux événements, e-mail.

### Dashboard (`/dashboard/*`, tous `"use client"` + `<DashboardLayout>`)

`DashboardLayout` : redirige vers login si non connecté, vers change-password si `password_changed=false`, vers `/profil` si non-admin sans aucune permission. `Sidebar` filtre les entrées via `MENU_PERMISSIONS` (`module:read`).

| Route | Permissions front | Service |
|---|---|---|
| `/dashboard` | — | stats + actions rapides (dont « Tester les notifications » avec `push:send`, `api.push.tester()`) |
| `/dashboard/members` | `members:*` | `api.membres` : liste, création (e-mail facultatif), import Excel/CSV, édition avec photo (`components/back-office/choix-photo.tsx`), rôles, (dés)activation, réinitialisation du mot de passe (`membres/reinitialisation-mot-de-passe.tsx`), export PDF |
| `/dashboard/news` (`?nouveau=1` ouvre le formulaire) | `news:*` | liste (en ligne / brouillons / archivées, recherche) + formulaire à côté : titre ≤ 30 car., image, pièce jointe PDF (plusieurs, remplacent les actuels) ou lien, « Enregistrer le brouillon » / « Publier », archiver / remettre en ligne |
| `/dashboard/events`, `/dashboard/events/nouveau` (`?copie=<id>` pour dupliquer), `/dashboard/events/[id]` (ancre `#inscrits`) | `events:*` | Liste (à venir / passés / brouillons), formulaire partagé `components/back-office/evenements/formulaire-evenement.tsx` avec aperçu, brouillon ou publication, nombre de places, inscriptions ouvertes / fermées, inscrits (recherche, export CSV, suppression `events:delete`) |
| `/dashboard/galerie` (`?nouveau=1` amène à l'envoi) | `galerie:*` | envoi de plusieurs photos / vidéos d'un coup (un POST par fichier, titre commun), grille avec sélection multiple (masquer / afficher via `is_active`, supprimer), panneau de modification. Liste chargée par `api.galerie.lister()` (authentifiée : médias masqués compris) |
| `/dashboard/resources` | `resources:*` | bibliothèque PDF : filtres par thème, tableau, formulaire à côté (PDF unique, titre, auteur, thème, résumé, mise en avant, Publier / Brouillon), archiver. `getRessourcesIslamiquesBureau()` / `getRessourceIslamiqueBureau(id)` (authentifiées : brouillons et archives compris) |
| `/dashboard/reminders` (`?nouveau=1` ouvre le formulaire) | `reminders:*` | liste par type + formulaire (texte arabe, traduction, source ou rapporteur) avec aperçu |
| `/dashboard/priere` | `prayer_times:*`, `prayer_spaces:*` | un seul écran : grille d'horaires en cours (adhan, iqama, Jumu'a, adhan joué ou silencieux par prière) + historique (`api.horaires`), espaces de prière (panneau d'édition avec carte). Composants : `components/back-office/priere/*` |
| `/dashboard/prayer-times`, `/dashboard/prayer-spaces` | — | redirigent vers `/dashboard/priere` |
| `/dashboard/roles` | `roles:*` (+ `permissions:read` pour la matrice, `members:read` pour les noms des titulaires) | un seul écran : liste des rôles, titulaires (ajout / retrait via `/api/userroles/`), matrice module × Voir/Créer/Modifier/Supprimer + autres droits, enregistrée en une fois. Rôle `admin` verrouillé. Services : `RolesService` (`lib/api/roles.ts`), `PermissionsService`. Composants : `components/back-office/roles/*` |
| `/dashboard/archives` (`?nouveau=1`) | `archives:*` (+ `news:read`, `events:read` pour les onglets) | onglets Documents (CRUD `api.archives`), Actualités archivées (remise en ligne), Événements passés (terminés, archivés ou annulés) |
| `/dashboard/permissions`, `/dashboard/settings` | — | redirigent vers `/dashboard/roles` |
| `/dashboard/profile` | — | redirige vers `/profil` |
| `/dashboard/analytics` | — | redirige vers `/dashboard` |

Les quatre écrans de contenu ci-dessus partagent `components/back-office/contenus/*` : `PageContenus` (garde de lecture), `EtatListe`, `ElementListe`, `CarteEditeur` (formulaire dans la page), `ChoixSegmente`, `ChoixImage` / `ChoixPdf` (aperçu, limite 10 Mo), `EtiquetteStatut`, `useActionContenu` (appel + message), `useSuppression` + `ConfirmationSuppression`, `DeclencheurNouveau` (`?nouveau=1`, sous `<Suspense>`).

### Écrans ajoutés le 18/12/2026

- `/dashboard/parametres` (`settings:read`, modification `settings:update`) : une seule rubrique affichée à la fois (`#adhesions`, `#securite`…), pour tenir dans la page ; `/dashboard/settings` y redirige.
- `/dashboard/journal` (`journal:read`) : actions du bureau, par jour et par rubrique.
- `/dashboard/members?demandes=1` : onglet « Demandes » (`components/back-office/membres/demandes-adhesion.tsx`).
- `/dashboard/events/nouveau` et `/[id]` : formulaire en onglets (Infos, Lieu, Affiche et supports, Publication, Inscrits), onglet ouvert gardé dans l’adresse (`useOngletUrl`). Pointage dans « Inscrits » (`evenements/pointage.tsx`). Le scan utilise `BarcodeDetector` (Chrome Android surtout) ; sinon, saisie du code ou liste.
- Billet QR : `components/evenements/billet.tsx` (bibliothèque `qrcode-generator`, aucun appel réseau), après une inscription et dans `/profil/evenements`.
- Mise en ligne programmée : `ReglageProgrammation` (`components/back-office/reglage.tsx`), actualités et événements.
- Coordonnées publiques : `useContact()` (`hooks/use-contact.ts`) lit les Paramètres, avec repli sur `lib/site.ts`.

## Composants

- Refonte (branche `refonte-design`) : `components/site/elements.tsx` (briques communes : `Surtitre`, `Titre`, `LienBouton`/`Bouton`, `Pastille`, `Photo`, `BlocDate`, `FilAriane`, `Message`, `NoteExemple`), `site/bandeau.tsx`, `site/rejoindre.tsx`, `site/jour-en-prieres.tsx` ; un dossier par page (`accueil/`, `contact/`, `prieres/`, `evenements/`, `ressources/`, `galerie/`). Textes fixes du site dans `lib/site.ts` (navigation, contact, photos, bureau). Données d'exemple (`lib/exemples.ts`) affichées seulement hors production ou avec `NEXT_PUBLIC_EXEMPLES=1`, signalées par une note visible. Hooks : `use-donnees`, `use-horaires`, `use-maintenant`, `use-installation`.

- `components/layout/` : `Header` (nav principale + menu « Plus », bouton profil/dashboard, menu mobile, variante `transparent`), `Footer`.
- `components/sections/` : ~33 sections de page. Dynamiques (appellent l'API) : `news-section`, `islamic-reminder-section`, `upcoming-events-section`, `featured-resources-section`, `resources-library-section`, `prayer-times-section`, `campus-spaces-section`. Les autres sont du contenu statique.
- `components/news/news-card.tsx`, `components/events/event-card.tsx` : cartes métier.
- `components/dashboard/` : `dashboard-layout.tsx`, `sidebar.tsx` (sidebar maison, pas celle de shadcn).
- `components/maps/location-picker.tsx` : sélection lat/lng (Leaflet).
- `components/animations/` : wrappers framer-motion (`FadeIn`, `ScaleIn`, `SlideIn`, `HoverLift`, `StaggerChildren`).
- `components/pwa/` : bandeau d'installation et feuille d'instructions Android.
- `components/ui/` : ~50 composants shadcn (dont beaucoup inutilisés) + `confirm-dialog.tsx` maison.

## Couche données

Tous les appels à l'API passent par `lib/api` ; aucun écran n'appelle `fetch` directement (sauf la lecture d'images en blob pour le partage).

```ts
import { api, ErreurApi, messageErreur, urlMedia } from "@/lib/api"
const evenements = await api.evenements.lister()
await api.membres.creer({ nom, prenom, telephone, filiere, genre })
```

| Fichier | Rôle |
|---|---|
| `configs/config.ts` | environnement seulement : `API_BASE_URL` (`NEXT_PUBLIC_API_BASE_URL`, défaut `http://localhost:8000` ; en production, l'API sur Coolify) et la clé push publique |
| `lib/api/jetons.ts` | session dans localStorage (`access_token`, `refresh_token`, `user`) ; utilisé par le client et `auth` uniquement |
| `lib/api/client.ts` | `requete()` : URL + paramètres, JSON ou FormData, jeton (`auth: "si-connecte" \| "oui" \| "non"`), **un seul** rafraîchissement partagé sur 401 puis nouvel essai, sinon événement `auth:logout` ; `liste()` (tableau ou `{results}`) ; `crud(base, libellé)` fabrique `lister/detail/creer/modifier/supprimer` |
| `lib/api/erreurs.ts` | `ErreurApi` (`statut`, `message`, `champs` par champ, `contenu` brut) construite depuis le format DRF ; messages français pour 403/404/413/429/5xx et serveur injoignable ; `messageErreur(e)` pour les écrans |
| `lib/api/auth.ts` | `connexion`, `deconnexion`, `moi`, `modifierProfil`, `mesPermissions`, `changerMotDePasse` ; `destinationApresConnexion()` |
| `lib/api/membres.ts` | bureau : `lister`, `detail`, `creer`, `modifier`, `supprimer`, `importer` |
| `lib/api/contenus.ts` | `evenements`, `inscriptions` (`lister`, `miennes`, `inscrire`, `supprimer`), `actualites`, `galerie`, `ressources`, `rappels` |
| `lib/api/priere.ts` | `horaires` (`actuels`, `enregistrer`…), `espaces` |
| `lib/api/roles.ts` | `roles`, `attributions` (qui a quel rôle), `permissions`, `permissionsDesRoles` |
| `lib/api/statistiques.ts`, `push.ts`, `media.ts` | chiffres du tableau de bord, appareils push, `urlMedia()` |
| `lib/api/index.ts` | l'objet `api` et les réexports : seul point d'import pour les écrans |

Lectures : `lister()` envoie le jeton s'il existe (le bureau voit alors aussi brouillons et éléments masqués) ; `listerPublic()` lit sans jeton, pour que le site public montre la même chose à tout le monde. Ajouter une route = une ligne dans le module du domaine, rien d'autre.

- `contexts/AuthContext.tsx` : `user`, `isAuthenticated`, `login`, `logout`, `refreshUser`, branché sur `api.auth` ; écoute `auth:logout` (session expirée) pour renvoyer vers la connexion.
- `hooks/use-permissions.ts` : `api.auth.mesPermissions()` chargé une fois pour toute la coque du bureau (`PermissionsProvider`) → `can(code)` (toujours vrai pour un admin).
- `types/index.ts` : types des entités (plus des types anciens `News`, `Event`, `IslamicResource`) ; `types/user.ts` et `types/dashboard.ts` contiennent des définitions divergentes/obsolètes.
- Clés localStorage : `access_token`, `refresh_token`, `user`, `fcm_token`, `push_prompt_seen`, + clés de l'adhan.

## PWA, push et adhan

- `next.config.mjs` : `withPWA({ swSrc: "service-worker/sw-src.js", fallbacks.document: "/offline.html" })`, `images.unoptimized`, `ignoreBuildErrors`.
- `lib/push/` : `firebase.ts` (init SDK), `push-client.ts` (token + enregistrement back), `push-provider.tsx` (messages au premier plan), `push-permission-prompt.tsx` (demande de permission), `service-worker-registrar.tsx`.
- `public/firebase-config.js` : config Firebase Web + clé VAPID, chargée par le layout et le SW.
- `lib/prayer/adhan-audio-trigger.tsx` : voir `01-architecture.md`.
- `lib/pwa/` : détection du navigateur Android et instructions d'installation.

## Conventions de code observées

- Pages longues et monolithiques (formulaires, tableaux, dialogues et logique dans un seul fichier de 500 à 1000 lignes).
- `useState` + `useEffect` pour charger ; toasts via `hooks/use-toast` (shadcn) ; `sonner` est installé (+ `components/ui/sonner.tsx`) mais inutilisé, et `hooks/use-toast.ts` est dupliqué dans `components/ui/use-toast.ts`.
- Classes Tailwind inline ; couleurs de marque via `ajemiua-*`, neutres via `gray-*`, alertes via `amber-*`.
- Textes UI en français, codés en dur (pas d'i18n).
