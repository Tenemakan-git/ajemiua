// Types des réponses de l'API (champs en snake_case, comme renvoyés par le back)

// User
export interface User {
  id: number;
  matricule: string;
  nom: string;
  prenom: string;
  filiere?: string;
  /** Licence 1, Master 2… (affiché sur la carte de membre) */
  niveau?: string | null;
  genre?: string;
  telephone: string;
  email?: string | null;
  /** URL de la photo de profil */
  photo?: string | null;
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
  /** ce que fait le rôle, en une phrase */
  description?: string | null;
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
  /** brouillon : visible seulement par le bureau */
  statut?: "brouillon" | "publie";
  /** mise en ligne programmée (ISO) ; null = tout de suite */
  programme_le?: string | null;
  /** dernier envoi de la notification aux membres (ISO) */
  notifiee_le?: string | null;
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
  /** brouillon | active | annule | archive */
  statut?: string
  visibilite?: string
  inscriptions_count?: number
  /** Nombre de places (null = sans limite) */
  places?: number | null
  places_restantes?: number | null
  inscriptions_ouvertes?: boolean
  /** inscription (billet) | libre (entrée libre, sans inscription) */
  mode_inscription?: "inscription" | "libre"
  /** ouverture des inscriptions (ISO) ; avant : « Bientôt » */
  ouverture_inscriptions?: string | null
  intervenant?: string | null
  published_at?: string | null
  /** mise en ligne programmée (ISO) ; null = tout de suite */
  programme_le?: string | null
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
  /** code du billet (QR) */
  code?: string
  /** null = pas encore pointé */
  presence?: "present" | "absent" | null
  pointe_le?: string | null
  created_at?: string
  updated_at?: string
}

/** Demande envoyée depuis « Devenir membre » */
export interface DemandeAdhesion {
  id: number
  nom: string
  prenom: string
  telephone: string
  email: string | null
  filiere: string
  niveau: string | null
  genre: "M" | "F"
  statut: "en_attente" | "validee" | "refusee"
  motif_refus: string | null
  membre: number | null
  matricule: string | null
  traite_par: string | null
  traite_le: string | null
  created_at: string
}

/** Une action du bureau (journal d'activité) */
export interface LigneJournal {
  id: number
  acteur: string
  acteur_id: number | null
  action: string
  module: string
  cible_id: number | null
  libelle: string | null
  created_at: string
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
  titre?: string | null;
  /** jour d'affichage (YYYY-MM-DD) ; null = à tour de rôle les jours sans rappel daté */
  date_prevue?: string | null;
  /** heure de la notification ce jour-là (HH:MM) ; null = heure des paramètres */
  heure_notification?: string | null;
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
  /** ouvertures ou téléchargements depuis le site */
  telechargements?: number;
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
  user?: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface GalerieMedia {
  id: number
  titre: string
  description?: string
  type: "photo" | "video"
  image?: string | null
  video?: string | null
  is_active?: boolean
  /** Remises de diplômes, Conférences, Solidarité… */
  categorie?: string | null
  /** nom commun des médias d'un même événement */
  album?: string | null
  /** date de la prise de vue (YYYY-MM-DD) */
  date_prise?: string | null
  /** durée d'une vidéo, en secondes */
  duree?: number | null
  /** mis en avant sur le site (« Album à la une ») */
  a_la_une?: boolean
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
  fajr_iqama?: string | null
  dhuhr_iqama?: string | null
  asr_iqama?: string | null
  maghrib_iqama?: string | null
  isha_iqama?: string | null
  /** Prière du vendredi */
  jumua?: string | null
  /** Prières pour lesquelles l'adhan est joué sur le site */
  adhan_prieres?: string[]
  /** méthode de calcul des heures proposées : mwl | egypte | umm_al_qura */
  methode_calcul?: string
  is_active: boolean
  created_at?: string
  updated_at?: string
}
