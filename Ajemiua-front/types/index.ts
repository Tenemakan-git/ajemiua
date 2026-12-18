// Types correspondant aux modèles Django

// User
export interface User {
  id: number;
  matricule: string;
  nom: string;
  prenom: string;
  filiere?: string;
  genre?: string;
  telephone: string;
  email?: string;
  date_joined: string;
  is_member: boolean;
  is_admin: boolean;
  is_active: boolean;
  is_staff: boolean;
  password_changed?: boolean;
  roles?: Array<Role | number>;
}

// Role
export interface Role {
  id: number;
  type: string;
  auteur_role?: number;
}

// UserRole
export interface UserRole {
  id: number;
  user: number;
  role: number;
  date_attribution: string;
}

export interface Permission {
  id: number
  code: string
  label: string
  description?: string
  created_at?: string
  updated_at?: string
}

export interface RolePermission {
  id: number
  role: number
  permission: number
  created_at?: string
}

// Actualite (correspond au modèle Django)
export interface Actualite {
  id: number;
  titre: string;
  contenu: string;
  media: string; // URL de l'image
  date: string; // Format: YYYY-MM-DD
  type: string;
  duree?: string;
  archived?: boolean;
  created_at?: string;
  user_display?: string;
  type_resource?: "lien" | "pdf";
  lien_resource?: string;
  fichier_resource?: string;
  fichier_resource_url?: string;
  pdfs?: Array<{
    id: number;
    actualite: number;
    fichier: string;
    fichier_url?: string;
  }>;
  user: number;
}

// Types pour les actualités (compatibilité frontend)
export interface News {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  image?: string;
  date: Date;
  category: "actualite" | "evenement" | "annonce";
  featured: boolean;
}

// Evenement (correspond au modèle Django)
export interface Evenement {
  id: number
  titre: string
  description: string
  date: string // Format: YYYY-MM-DD
  date_debut?: string | null
  date_fin?: string | null
  timezone?: string | null
  media: string // URL de l'image
  type: string
  type_resource?: "lien" | "pdf"
  lien_resource?: string
  fichier_resource?: string
  fichier_resource_url?: string
  pdfs?: Array<{
    id: number
    evenement: number
    fichier: string
    fichier_url?: string
  }>
  statut?: string
  visibilite?: string
  inscriptions_count?: number
  published_at?: string | null
  lieu_nom?: string | null
  lieu_adresse?: string | null
  lieu_lat?: string | null
  lieu_lng?: string | null
  created_at?: string
  updated_at?: string
  user?: number
}

export interface InscriptionEvenement {
  id: number
  evenement: number
  user?: number | null
  user_display?: string
  user_matricule?: string
  user_telephone?: string
  nom_complet?: string | null
  email?: string | null
  telephone?: string | null
  statut?: string
  created_at?: string
  updated_at?: string
}

// Types pour les événements (compatibilité frontend)
export interface Event {
  id: string;
  title: string;
  description: string;
  date: Date;
  endDate?: Date;
  location: string;
  image?: string;
  category: "conference" | "cours" | "social" | "culturel";
  registrationRequired: boolean;
  maxParticipants?: number;
}

// RappelIslamique (correspond au modèle Django)
export interface RappelIslamique {
  id: number;
  contenu_arabe?: string;
  traduction?: string;
  type: string;
  rapporter_par?: string;
  source?: string;
  user?: number;
  created_at?: string;
  updated_at?: string;
}

// RessourceIslamique (correspond au modèle Django)
export interface RessourceIslamique {
  id: number;
  titre: string;
  description?: string;
  contenu?: string;
  type: "article" | "pdf" | "video" | "audio";
  categorie?: "tajwid" | "fiqh" | "aqida" | "hadith" | "coran" | "general";
  url?: string | null;
  image_couverture?: string | null;
  auteur_nom?: string | null;
  date_publication?: string | null;
  duree_secondes?: number | null;
  statut?: "brouillon" | "publie" | "archive";
  is_featured?: boolean;
  created_at?: string;
  updated_at?: string;
  user?: number | null;
  files_count?: number;
  files?: RessourceIslamiqueFile[];
  fichier?: string;
}

export interface RessourceIslamiqueFile {
  id: number;
  resource: number;
  fichier: string;
  /** adresse signée (Cloudinary) à préférer pour l'ouverture */
  fichier_url?: string;
  label?: string | null;
  mime_type?: string | null;
}

// Types pour les ressources islamiques (compatibilité frontend)
export interface IslamicResource {
  id: string;
  title: string;
  description: string;
  type: "article" | "pdf" | "video" | "audio";
  category: "tajwid" | "fiqh" | "aqida" | "hadith" | "coran" | "general";
  url?: string;
  downloadUrl?: string;
  author?: string;
  date: Date;
}

// Archive (correspond au modèle Django)
export interface Archive {
  id: number;
  titre: string;
  contenu: string;
  type: string;
  user?: number;
}

export interface GalerieMedia {
  id: number
  titre: string
  description?: string
  type: "photo" | "video"
  image?: string | null
  video?: string | null
  is_active?: boolean
  created_at?: string
  user?: number | null
}

// Types pour l'authentification
export interface LoginCredentials {
  matricule: string;
  password: string;
}

export interface RegisterData {
  matricule: string;
  nom: string;
  prenom: string;
  telephone: string;
  password: string;
}

export interface AuthResponse {
  tokens?: {
    access: string;
    refresh: string;
  };
  id?: number;
  matricule?: string;
  nom?: string;
  prenom?: string;
  filiere?: string;
  genre?: string;
  telephone?: string;
  email?: string;
  date_joined?: string;
  is_member?: boolean;
  is_admin?: boolean;
  is_active?: boolean;
  is_staff?: boolean;
  password_changed?: boolean;
  password_change_required?: boolean;
  message?: string;
  admin?: User;
}

export interface RegisterResponse {
  message: string;
}

export interface AdminAuthResponse {
  admin: User;
  tokens: {
    access: string;
    refresh: string;
  };
}

// Types pour les membres du bureau
export interface ExecutiveMember {
  id: string;
  name: string;
  position: string;
  description?: string;
  image?: string;
  email?: string;
  phone?: string;
}

// Types pour les espaces de prière
export interface PrayerSpace {
  id: number | string;
  name: string;
  campus: string;
  location: string;
  description: string;
  latitude?: number | string | null
  longitude?: number | string | null
  map_url?: string
  images: string[];
  capacity?: number;
  facilities: string[];
  prayerTimes?: {
    fajr: string;
    dhuhr: string;
    asr: string;
    maghrib: string;
    isha: string;
  };
}

export interface PrayerTimeConfig {
  id: number
  city: string
  country: string
  timezone: string
  effective_date: string
  fajr: string
  dhuhr: string
  asr: string
  maghrib: string
  isha: string
  is_active: boolean
  created_at?: string
  updated_at?: string
}
