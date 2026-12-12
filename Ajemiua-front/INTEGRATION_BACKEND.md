# Intégration Backend - Documentation

Ce document décrit l'intégration du frontend Next.js avec le backend Django.

## Configuration

### Variables d'environnement

Créez un fichier `.env.local` à la racine du projet frontend avec la configuration suivante :

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

Par défaut, l'URL de l'API est `http://localhost:8000`. Modifiez cette valeur selon votre configuration.

## Structure de l'API

### Authentification

- **POST** `/register/` - Inscription d'un nouvel utilisateur
  - Body: `{ matricule, nom, prenom, telephone, password }`
  - Retourne: `{ tokens: { access, refresh }, id, matricule, nom, prenom, telephone, date_joined }`

- **POST** `/login/` - Connexion
  - Body: `{ matricule, password }`
  - Retourne: `{ tokens: { access, refresh }, id, matricule, nom, prenom, telephone, date_joined }`

- **POST** `/logout/` - Déconnexion
  - Headers: `Authorization: Bearer <access_token>`
  - Body: `{ refresh: <refresh_token> }`

- **POST** `/token/refresh/` - Rafraîchir le token d'accès
  - Body: `{ refresh: <refresh_token> }`
  - Retourne: `{ access: <new_access_token> }`

- **GET** `/user/` - Obtenir les informations de l'utilisateur connecté
  - Headers: `Authorization: Bearer <access_token>`

### Endpoints API

- **GET** `/api/actualites/` - Liste des actualités
- **GET** `/api/actualites/{id}/` - Détails d'une actualité
- **POST** `/api/actualites/` - Créer une actualité (authentification requise)

- **GET** `/api/evenements/` - Liste des événements (authentification requise)
- **GET** `/api/evenements/{id}/` - Détails d'un événement
- **POST** `/api/evenements/` - Créer un événement (authentification requise)

- **GET** `/api/rappel-islamique/` - Liste des rappels islamiques
- **GET** `/api/ressourceislamique/` - Liste des ressources islamiques
- **GET** `/api/archives/` - Liste des archives

## Services Frontend

### AuthService (`lib/api/auth.ts`)

Service pour gérer l'authentification :

```typescript
import { AuthService } from '@/lib/api/auth'

// Inscription
await AuthService.register({ matricule, nom, prenom, telephone, password })

// Connexion
await AuthService.login({ matricule, password })

// Déconnexion
await AuthService.logout()

// Rafraîchir le token
await AuthService.refreshToken()

// Obtenir les informations utilisateur
await AuthService.getUserInfo()

// Vérifier si connecté
AuthService.isAuthenticated()

// Obtenir l'utilisateur stocké
AuthService.getStoredUser()
```

### DataService (`lib/api/data.ts`)

Service pour récupérer les données :

```typescript
import { DataService } from '@/lib/api/data'

// Actualités
const actualites = await DataService.getActualites()
const actualite = await DataService.getActualiteById(id)

// Événements
const evenements = await DataService.getEvenements()
const evenement = await DataService.getEvenementById(id)

// Rappels islamiques
const rappels = await DataService.getRappelsIslamiques()

// Ressources islamiques
const ressources = await DataService.getRessourcesIslamiques()

// Archives
const archives = await DataService.getArchives()

// Obtenir l'URL complète d'un média
const mediaUrl = DataService.getMediaUrl(mediaPath)
```

### Contexte d'authentification (`contexts/AuthContext.tsx`)

Hook React pour gérer l'authentification :

```typescript
import { useAuth } from '@/contexts/AuthContext'

function MyComponent() {
  const { user, isAuthenticated, isLoading, login, register, logout } = useAuth()
  
  // ...
}
```

## Configuration CORS Backend

Assurez-vous que le backend Django autorise les requêtes depuis le frontend. Dans `settings.py` :

```python
INSTALLED_APPS = [
    # ...
    'corsheaders',
]

MIDDLEWARE = [
    # ...
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.common.CommonMiddleware',
    # ...
]

# Configuration CORS
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",  # URL du frontend Next.js en développement
    "http://127.0.0.1:3000",
]

# Ou pour autoriser toutes les origines en développement (non recommandé en production)
# CORS_ALLOW_ALL_ORIGINS = True
```

## Types TypeScript

Les types TypeScript correspondent aux modèles Django :

- `User` - Utilisateur
- `Actualite` - Actualité
- `Evenement` - Événement
- `RappelIslamique` - Rappel islamique
- `RessourceIslamique` - Ressource islamique
- `Archive` - Archive
- `Role` - Rôle
- `UserRole` - Rôle utilisateur

## Gestion des tokens

Les tokens JWT sont automatiquement stockés dans le `localStorage` :
- `access_token` - Token d'accès (durée de vie: 15 minutes)
- `refresh_token` - Token de rafraîchissement (durée de vie: 14 jours)
- `user` - Informations utilisateur (JSON)

Le token d'accès est automatiquement inclus dans les en-têtes des requêtes authentifiées.

## Sections adaptées

Les sections suivantes ont été adaptées pour récupérer les données depuis le backend :

- `NewsSection` - Affiche les actualités depuis `/api/actualites/`
- `UpcomingEventsSection` - Affiche les événements depuis `/api/evenements/`
- `IslamicReminderSection` - Affiche les rappels depuis `/api/rappel-islamique/`
- `FeaturedResourcesSection` - Affiche les ressources depuis `/api/ressourceislamique/`

## Pages d'authentification

Les pages suivantes ont été adaptées pour utiliser l'API réelle :

- `/authentification/login` - Connexion avec matricule et mot de passe
- `/authentification/register` - Inscription avec matricule, nom, prénom, téléphone et mot de passe

## Notes importantes

1. **Authentification requise** : Certains endpoints nécessitent une authentification. Le token est automatiquement inclus dans les en-têtes.

2. **Gestion des erreurs** : Les erreurs sont gérées et affichées à l'utilisateur via des toasts.

3. **Rafraîchissement automatique** : Le token d'accès est automatiquement rafraîchi lorsqu'il expire.

4. **Médias** : Les URLs des médias sont automatiquement complétées avec l'URL de base de l'API.

5. **CORS** : Assurez-vous que le backend autorise les requêtes depuis le frontend en configurant CORS correctement.

