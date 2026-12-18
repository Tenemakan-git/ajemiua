# 05 — Design : état avant refonte, puis refonte

Origine : interface générée initialement avec **v0** (Vercel) puis étendue à la main ; base shadcn/ui « new-york » en `neutral`.

## Identité

- Logo : `public/images/AJEMIUA-logo.jpeg` (rond, affiché en cercle) + `AJEMIUA-logo-removebg-preview.png` ; logo de l'université `iua-logo-bg.png`.
- Nom affiché : « AJEMIUA — Association des Jeunes Étudiants Musulmans ».
- Ton : institutionnel/associatif, religieux (rappels en arabe + traduction).

## Couleurs (`app/globals.css`)

Tokens shadcn standards en niveaux de gris (`--primary` ≈ noir), plus des tokens de marque ajoutés :

| Token | Clair | Sombre | Usage |
|---|---|---|---|
| `--ajemiua-primary` | `oklch(0.45 0.15 142)` vert | `oklch(0.55 0.15 142)` | couleur dominante (header actif, boutons, titres, footer, fonds de hero) |
| `--ajemiua-secondary` | `oklch(0.65 0.18 195)` bleu-cyan | `oklch(0.7 0.18 195)` | accents (mot « AJEMIUA » du hero, icônes) |
| `--ajemiua-accent` | `oklch(0.55 0.12 142)` vert plus clair | | fin de dégradés, badges |
| `--ajemiua-muted` | `oklch(0.95 0.02 142)` vert très pâle | | fonds de survol, pastilles de nav |
| `--ajemiua-muted-foreground` | `oklch(0.4 0.1 142)` | | sous-titres |

Usage mesuré dans le code : `text-ajemiua-primary` (216×), `bg-ajemiua-primary` (86×), `bg-ajemiua-accent` (66×), mais aussi beaucoup de couleurs Tailwind brutes : `gray-*` (≈ 300×), `amber-*` (≈ 190×, utilisé pour les alertes/avertissements **et** pour `--destructive`, qui est jaune au lieu de rouge), quelques `blue-*`/`green-*`. `theme_color` PWA = `#000000`, sans lien avec la marque.

Mode sombre : variables définies mais **aucun sélecteur de thème** n'est branché (`next-themes` installé, `ThemeProvider` non monté) et de nombreuses classes `bg-white`/`text-gray-*` codées en dur le casseraient.

## Typographie

Geist Sans (texte) et Geist Mono via le package `geist`. Aucune police arabe dédiée pour les textes coraniques/hadiths. Titres : `font-bold`, tailles `text-3xl → text-6xl` sur le hero.

## Mise en page et composants

- Conteneur `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`.
- Header sticky blanc translucide (`bg-white/80 backdrop-blur`), liens en pilules arrondies, logo rond + nom sur deux lignes.
- Hero de l'accueil : dégradé vert `from-ajemiua-primary to-ajemiua-accent`, bulles floues animées, grand logo circulaire, CTA blanc + CTA outline, « 3000+ membres ».
- Pages internes : sections empilées (hero coloré → contenus en cartes `Card` arrondies `rounded-xl`, ombres légères), grilles 1/2/3 colonnes.
- Animations framer-motion omniprésentes (fade, scale, hover lift, compteurs animés), parfois lourdes (bulles en boucle infinie).
- Footer vert plein, liens en blanc à 80 % d'opacité.
- Dashboard : sidebar verte fixe (sidebar maison), contenu sur fond `bg-gray-50`, tableaux shadcn, dialogues modaux pour les formulaires, cartes de stats.
- Icônes : `lucide-react`.

## Perception générale (constat pour la refonte)

Visuel « template v0 2023 » : dégradés verts génériques, cartes uniformes, beaucoup d'animations décoratives, peu de hiérarchie éditoriale, cohérence de couleurs faible (gris/ambre/bleu en dur), aucune identité islamique/visuelle propre (motifs, typographie arabe), dashboard fonctionnel mais dense. Voir `06-points-faibles.md` pour les axes de refonte.

## Design de la refonte (branche `refonte-design`, décembre 2026)

Référence visuelle : les maquettes validées (`maquette/*.html`, non versionnées).

- **Couleurs** (`app/globals.css`, `@theme inline`) : `vert` #0B4A31, `vert-nuit` #08301F (pied de page), `bleu` #2AA8E0, `bleu-fonce` #1A8CC8, `bleu-clair` #7FD3F5, `bleu-pale` #E3F4FC, `surtitre` #075A85, `or` #B8893B, plus les gris `encre`, `texte`, `gris`, `discret`, `brume`, `trait`, `bordure`, `menthe`. Les anciens jetons `ajemiua-*` pointent sur la nouvelle palette (le dashboard suit). Texte blanc sur les fonds bleus.
- **Polices** (`next/font`) : Newsreader (titres, `font-serif`), Plus Jakarta Sans (texte, `font-sans`), Amiri (arabe, `font-arabic`).
- **Règles** : étoile khatam devant les surtitres ; grand héros seulement sur l'accueil, bandeau moyen sur À propos, Événements et Galerie, bandeau compact sur Contact ; **pas de héros** sur Ressources et Espaces de prière (barre de menu verte puis titre sur fond blanc) ; objets réalistes sans cadre coloré (téléphone, boussole, étagère, livre du rappel) ; pas de flèches décoratives ; pas d'audio qui ne se lit pas ; pas de mention « iPhone » (PWA). Menu complet au-delà de 1300 px, menu burger en dessous. Bandeau « Rejoindre » limité à 1600 px de large.
- **Largeurs** : conteneur 1280 px avec 40 px de marge (contenu 1200 px, aligné sur le menu) ; les encadrés de fond (cartes horaires, filtres) peuvent prendre 1280 px.
