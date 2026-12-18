import {
  getApiUrl,
  API_ENDPOINTS,
  getAuthHeaders,
  getFormDataHeaders,
} from "../../configs/config";
import { authFetch } from "@/lib/api/auth-fetch";
import type {
  Actualite,
  Role,
  UserRole,
  Evenement,
  InscriptionEvenement,
  RappelIslamique,
  RessourceIslamique,
  Archive,
  GalerieMedia,
  PrayerSpace,
} from "@/types";
import { API_BASE_URL } from "../../configs/config";

export type DashboardStats = {
  members_active: number
  events: number
  resources: number
  engagement_pct: number
}

const formatApiError = (error: any): string => {
  if (!error) return "Erreur"
  if (typeof error === "string") return error
  if (typeof error?.detail === "string") return error.detail
  if (typeof error?.message === "string") return error.message

  if (Array.isArray(error)) {
    const first = error[0]
    return typeof first === "string" ? first : JSON.stringify(first)
  }

  if (typeof error === "object") {
    const entries = Object.entries(error)
    if (entries.length === 0) return "Erreur"
    const [k, v] = entries[0]
    if (Array.isArray(v)) return `${k}: ${v[0]}`
    if (typeof v === "string") return `${k}: ${v}`
    return `${k}: ${JSON.stringify(v)}`
  }

  return "Erreur"
}

// Service pour récupérer les données depuis l'API
export class DataService {
  static async getDashboardStats(): Promise<DashboardStats> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.DASHBOARD_STATS), {
      method: "GET",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: "Erreur" }))
      throw new Error(formatApiError(error) || "Erreur lors de la récupération des statistiques")
    }

    return await response.json()
  }

  /**
   * Récupérer toutes les actualités
   */
  static async getActualites(): Promise<Actualite[]> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.ACTUALITES), {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error("Erreur lors de la récupération des actualités");
    }

    const data = await response.json();
    return Array.isArray(data) ? data : data.results || [];
  }

  static async getRessourceIslamique(id: number): Promise<RessourceIslamique> {
    const response = await fetch(getApiUrl(`${API_ENDPOINTS.RESSOURCE_ISLAMIQUE}${id}/`), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      throw new Error("Erreur lors de la récupération de la ressource islamique")
    }

    return (await response.json()) as RessourceIslamique
  }

  /**
   * Bureau : tous les médias de la galerie, masqués compris (requête authentifiée, galerie:read)
   */
  static async getGalerieMediaBureau(): Promise<GalerieMedia[]> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.GALERIE), {
      method: "GET",
      headers: getAuthHeaders(),
    })
    if (!response.ok) throw new Error("Erreur lors du chargement de la galerie")
    const data = await response.json()
    return Array.isArray(data) ? data : data.results || []
  }

  /**
   * Bureau : toutes les ressources, brouillons et archivées comprises (requête authentifiée, resources:read)
   */
  static async getRessourcesIslamiquesBureau(): Promise<RessourceIslamique[]> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.RESSOURCE_ISLAMIQUE), {
      method: "GET",
      headers: getAuthHeaders(),
    })
    if (!response.ok) throw new Error("Erreur lors de la récupération des ressources islamiques")
    const data = await response.json()
    return Array.isArray(data) ? data : data.results || []
  }

  /**
   * Bureau : détail d'une ressource avec ses fichiers, même non publiée (requête authentifiée)
   */
  static async getRessourceIslamiqueBureau(id: number): Promise<RessourceIslamique> {
    const response = await authFetch(getApiUrl(`${API_ENDPOINTS.RESSOURCE_ISLAMIQUE}${id}/`), {
      method: "GET",
      headers: getAuthHeaders(),
    })
    if (!response.ok) throw new Error("Erreur lors de la récupération de la ressource islamique")
    return (await response.json()) as RessourceIslamique
  }

  static async getRoles(): Promise<Role[]> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.ROLES), {
      method: "GET",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      throw new Error("Erreur lors de la récupération des rôles")
    }

    const data = await response.json()
    return Array.isArray(data) ? data : data.results || []
  }

  static async getUserRoles(): Promise<UserRole[]> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.USER_ROLES), {
      method: "GET",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      throw new Error("Erreur lors de la récupération des rôles utilisateur")
    }

    const data = await response.json()
    return Array.isArray(data) ? data : data.results || []
  }

  static async getPrayerTimesCurrent(): Promise<any> {
    const url = `${API_ENDPOINTS.PRAYER_TIMES}current/`
    const response = await fetch(getApiUrl(url), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      throw new Error("Erreur lors de la récupération des horaires de prière")
    }

    return await response.json()
  }

  static async getPrayerSpaces(): Promise<PrayerSpace[]> {
    const response = await fetch(getApiUrl(API_ENDPOINTS.PRAYER_SPACES), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      throw new Error("Erreur lors de la récupération des espaces de prière")
    }

    const data = await response.json()
    return Array.isArray(data) ? data : data.results || []
  }

  static async createPrayerSpace(data: Partial<PrayerSpace>): Promise<PrayerSpace> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.PRAYER_SPACES), {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: "Erreur lors de la création" }))
      throw new Error(formatApiError(error) || "Erreur lors de la création")
    }

    return await response.json()
  }

  static async updatePrayerSpace(id: string | number, data: Partial<PrayerSpace>): Promise<PrayerSpace> {
    const response = await authFetch(getApiUrl(`${API_ENDPOINTS.PRAYER_SPACES}${id}/`), {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: "Erreur lors de la modification" }))
      throw new Error(formatApiError(error) || "Erreur lors de la modification")
    }

    return await response.json()
  }

  static async deletePrayerSpace(id: string | number): Promise<void> {
    const response = await authFetch(getApiUrl(`${API_ENDPOINTS.PRAYER_SPACES}${id}/`), {
      method: "DELETE",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: "Erreur lors de la suppression" }))
      throw new Error(formatApiError(error) || "Erreur lors de la suppression")
    }
  }

  static async getPrayerTimeConfigs(): Promise<any[]> {
    const response = await fetch(getApiUrl(API_ENDPOINTS.PRAYER_TIMES), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      throw new Error("Erreur lors de la récupération des configs horaires")
    }

    const data = await response.json()
    return Array.isArray(data) ? data : data.results || []
  }

  static async createPrayerTimeConfig(data: any): Promise<any> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.PRAYER_TIMES), {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: "Erreur lors de la création" }))
      throw new Error(error.detail || error.message || "Erreur lors de la création")
    }

    return await response.json()
  }

  static async updatePrayerTimeConfig(id: string | number, data: any): Promise<any> {
    const response = await authFetch(getApiUrl(`${API_ENDPOINTS.PRAYER_TIMES}${id}/`), {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: "Erreur lors de la modification" }))
      throw new Error(error.detail || error.message || "Erreur lors de la modification")
    }

    return await response.json()
  }

  static async deletePrayerTimeConfig(id: string | number): Promise<void> {
    const response = await authFetch(getApiUrl(`${API_ENDPOINTS.PRAYER_TIMES}${id}/`), {
      method: "DELETE",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: "Erreur lors de la suppression" }))
      throw new Error(error.detail || error.message || "Erreur lors de la suppression")
    }
  }

  /**
   * S'inscrire à un événement (public ou connecté)
   */
  static async createInscriptionEvenement(payload: {
    evenement: number
    nom_complet?: string
    email?: string
    telephone?: string
  }): Promise<InscriptionEvenement> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.INSCRIPTIONS_EVENEMENT), {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de l'inscription" }))
      throw new Error(
        error.detail || error.message || "Erreur lors de l'inscription à l'événement",
      )
    }

    return await response.json()
  }

  /** Toutes les inscriptions (sans filtre) si `evenementId` est omis — permission events:read */
  static async getInscriptionsEvenement(evenementId?: number): Promise<InscriptionEvenement[]> {
    const url =
      evenementId === undefined
        ? API_ENDPOINTS.INSCRIPTIONS_EVENEMENT
        : `${API_ENDPOINTS.INSCRIPTIONS_EVENEMENT}?evenement=${evenementId}`
    const response = await authFetch(getApiUrl(url), {
      method: "GET",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la récupération des inscrits" }))
      throw new Error(
        error.detail || error.message || "Erreur lors de la récupération des inscrits",
      )
    }

    const data = await response.json()
    return Array.isArray(data) ? data : data.results || []
  }

  /** Supprime une inscription — permission events:delete */
  static async deleteInscriptionEvenement(id: number): Promise<void> {
    const response = await authFetch(getApiUrl(`${API_ENDPOINTS.INSCRIPTIONS_EVENEMENT}${id}/`), {
      method: "DELETE",
      headers: getAuthHeaders(),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: "Erreur lors de la suppression de l'inscription" }))
      throw new Error(error.detail || error.message || "Erreur lors de la suppression de l'inscription")
    }
  }

  static async getMyInscriptionsEvenement(): Promise<InscriptionEvenement[]> {
    const url = `${API_ENDPOINTS.INSCRIPTIONS_EVENEMENT}mine/`
    const response = await authFetch(getApiUrl(url), {
      method: "GET",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la récupération de vos inscriptions" }))
      throw new Error(
        error.detail || error.message || "Erreur lors de la récupération de vos inscriptions",
      )
    }

    const data = await response.json()
    return Array.isArray(data) ? data : data.results || []
  }

  static async getPublicRappelsIslamiques(): Promise<RappelIslamique[]> {
    const response = await fetch(getApiUrl(API_ENDPOINTS.RAPPEL_ISLAMIQUE), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error("Erreur lors de la récupération des rappels islamiques");
    }

    const data = await response.json();
    return Array.isArray(data) ? data : data.results || [];
  }

  /**
   * Récupérer une actualité par ID
   */
  static async getActualiteById(id: number): Promise<Actualite> {
    const response = await authFetch(
      getApiUrl(`${API_ENDPOINTS.ACTUALITES}${id}/`),
      {
        method: "GET",
        headers: getAuthHeaders(),
      },
    );

    if (!response.ok) {
      throw new Error("Erreur lors de la récupération de l'actualité");
    }

    return await response.json();
  }

  static async updateRessourceIslamique(
    id: number,
    data: FormData,
  ): Promise<RessourceIslamique> {
    const response = await authFetch(
      getApiUrl(`${API_ENDPOINTS.RESSOURCE_ISLAMIQUE}${id}/`),
      {
        method: "PATCH",
        headers: getFormDataHeaders(),
        body: data,
      },
    );

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la modification" }));
      throw new Error(
        error.detail ||
          error.message ||
          "Erreur lors de la modification de la ressource islamique",
      );
    }

    return await response.json();
  }

  static async deleteRessourceIslamique(id: number): Promise<void> {
    const response = await authFetch(
      getApiUrl(`${API_ENDPOINTS.RESSOURCE_ISLAMIQUE}${id}/`),
      {
        method: "DELETE",
        headers: getAuthHeaders(),
      },
    );

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la suppression" }));
      throw new Error(
        error.detail ||
          error.message ||
          "Erreur lors de la suppression de la ressource islamique",
      );
    }
  }

  static async updateEvenement(id: number, data: FormData): Promise<Evenement> {
    const response = await authFetch(
      getApiUrl(`${API_ENDPOINTS.EVENEMENTS}${id}/`),
      {
        method: "PATCH",
        headers: getFormDataHeaders(),
        body: data,
      },
    );

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la modification" }));
      throw new Error(
        error.detail ||
          error.message ||
          "Erreur lors de la modification de l'événement",
      );
    }

    return await response.json();
  }

  static async deleteEvenement(id: number): Promise<void> {
    const response = await authFetch(
      getApiUrl(`${API_ENDPOINTS.EVENEMENTS}${id}/`),
      {
        method: "DELETE",
        headers: getAuthHeaders(),
      },
    );

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la suppression" }));
      throw new Error(
        error.detail ||
          error.message ||
          "Erreur lors de la suppression de l'événement",
      );
    }
  }

  static async updateRappelIslamique(
    id: number,
    data: FormData,
  ): Promise<RappelIslamique> {
    const response = await authFetch(
      getApiUrl(`${API_ENDPOINTS.RAPPEL_ISLAMIQUE}${id}/`),
      {
        method: "PATCH",
        headers: getFormDataHeaders(),
        body: data,
      },
    );

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la modification" }));
      throw new Error(
        error.detail ||
          error.message ||
          "Erreur lors de la modification du rappel islamique",
      );
    }

    return await response.json();
  }

  static async deleteRappelIslamique(id: number): Promise<void> {
    const response = await authFetch(
      getApiUrl(`${API_ENDPOINTS.RAPPEL_ISLAMIQUE}${id}/`),
      {
        method: "DELETE",
        headers: getAuthHeaders(),
      },
    );

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la suppression" }));
      throw new Error(
        error.detail ||
          error.message ||
          "Erreur lors de la suppression du rappel islamique",
      );
    }
  }

  /**
   * Créer une nouvelle actualité (authentification requise)
   */
  static async createActualite(data: FormData): Promise<Actualite> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.ACTUALITES), {
      method: "POST",
      headers: getFormDataHeaders(),
      body: data,
    });

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la création" }));
      throw new Error(
        error.detail ||
          error.message ||
          "Erreur lors de la création de l'actualité",
      );
    }

    return await response.json();
  }

  static async updateActualite(id: number, data: FormData): Promise<Actualite> {
    const response = await authFetch(
      getApiUrl(`${API_ENDPOINTS.ACTUALITES}${id}/`),
      {
        method: "PATCH",
        headers: getFormDataHeaders(),
        body: data,
      },
    );

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la modification" }));
      throw new Error(
        error.detail ||
          error.message ||
          "Erreur lors de la modification de l'actualité",
      );
    }

    return await response.json();
  }

  static async deleteActualite(id: number): Promise<void> {
    const response = await authFetch(
      getApiUrl(`${API_ENDPOINTS.ACTUALITES}${id}/`),
      {
        method: "DELETE",
        headers: getAuthHeaders(),
      },
    );

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la suppression" }));
      throw new Error(
        error.detail ||
          error.message ||
          "Erreur lors de la suppression de l'actualité",
      );
    }
  }

  /**
   * Récupérer tous les événements
   */
  static async getEvenements(): Promise<Evenement[]> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.EVENEMENTS), {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error("Erreur lors de la récupération des événements");
    }

    const data = await response.json();
    return Array.isArray(data) ? data : data.results || [];
  }

  /**
   * Récupérer un événement par ID
   */
  static async getEvenementById(id: number): Promise<Evenement> {
    const response = await authFetch(
      getApiUrl(`${API_ENDPOINTS.EVENEMENTS}${id}/`),
      {
        method: "GET",
        headers: getAuthHeaders(),
      },
    );

    if (!response.ok) {
      throw new Error("Erreur lors de la récupération de l'événement");
    }

    return await response.json();
  }

  /**
   * Créer un nouvel événement (authentification requise)
   */
  static async createEvenement(data: FormData): Promise<Evenement> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.EVENEMENTS), {
      method: "POST",
      headers: getFormDataHeaders(),
      body: data,
    });

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la création" }));
      throw new Error(
        error.detail ||
          error.message ||
          "Erreur lors de la création de l'événement",
      );
    }

    return await response.json();
  }

  /**
   * Récupérer tous les rappels islamiques
   */
  static async getRappelsIslamiques(): Promise<RappelIslamique[]> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.RAPPEL_ISLAMIQUE), {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error("Erreur lors de la récupération des rappels islamiques");
    }

    const data = await response.json();
    return Array.isArray(data) ? data : data.results || [];
  }

  /**
   * Récupérer toutes les ressources islamiques
   */
  static async getRessourcesIslamiques(): Promise<RessourceIslamique[]> {
    const response = await fetch(getApiUrl(API_ENDPOINTS.RESSOURCE_ISLAMIQUE), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(
        "Erreur lors de la récupération des ressources islamiques",
      );
    }

    const data = await response.json();
    return Array.isArray(data) ? data : data.results || [];
  }

  /**
   * Créer un nouveau rappel islamique (authentification requise)
   */
  static async createRappelIslamique(data: FormData): Promise<RappelIslamique> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.RAPPEL_ISLAMIQUE), {
      method: "POST",
      headers: getFormDataHeaders(),
      body: data,
    });

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la création" }));
      throw new Error(
        error.detail ||
          error.message ||
          "Erreur lors de la création du rappel islamique",
      );
    }

    return await response.json();
  }

  /**
   * Créer une nouvelle ressource islamique (authentification requise)
   */
  static async createRessourceIslamique(
    data: FormData,
  ): Promise<RessourceIslamique> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.RESSOURCE_ISLAMIQUE), {
      method: "POST",
      headers: getFormDataHeaders(),
      body: data,
    });

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la création" }));
      throw new Error(
        error.detail ||
          error.message ||
          "Erreur lors de la création de la ressource islamique",
      );
    }

    return await response.json();
  }

  /**
   * Récupérer toutes les archives
   */
  static async getArchives(): Promise<Archive[]> {
    const response = await fetch(getApiUrl(API_ENDPOINTS.ARCHIVES), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error("Erreur lors de la récupération des archives");
    }

    const data = await response.json();
    return Array.isArray(data) ? data : data.results || [];
  }

  /**
   * Récupérer les médias de galerie (public)
   */
  static async getGalerieMedia(): Promise<GalerieMedia[]> {
    const response = await fetch(getApiUrl(API_ENDPOINTS.GALERIE), {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      throw new Error("Erreur lors de la récupération de la galerie")
    }

    const data = await response.json()
    return Array.isArray(data) ? data : data.results || []
  }

  /**
   * Créer un média de galerie (admin)
   */
  static async createGalerieMedia(data: FormData): Promise<GalerieMedia> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.GALERIE), {
      method: "POST",
      headers: getFormDataHeaders(),
      body: data,
    })

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la création" }))
      throw new Error(
        error.detail || error.message || "Erreur lors de la création du média",
      )
    }

    return await response.json()
  }

  static async updateGalerieMedia(id: number, data: FormData): Promise<GalerieMedia> {
    const response = await authFetch(getApiUrl(`${API_ENDPOINTS.GALERIE}${id}/`), {
      method: "PATCH",
      headers: getFormDataHeaders(),
      body: data,
    })

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la modification" }))
      throw new Error(
        error.detail || error.message || "Erreur lors de la modification du média",
      )
    }

    return await response.json()
  }

  static async deleteGalerieMedia(id: number): Promise<void> {
    const response = await authFetch(getApiUrl(`${API_ENDPOINTS.GALERIE}${id}/`), {
      method: "DELETE",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la suppression" }))
      throw new Error(
        error.detail || error.message || "Erreur lors de la suppression du média",
      )
    }
  }

  /**
   * Obtenir l'URL complète d'une image/media
   */
  static getMediaUrl(mediaPath: string): string {
    if (!mediaPath) return "/placeholder.svg";
    if (mediaPath.startsWith("http")) return mediaPath;

    let path = mediaPath.trim()

    if (!path.startsWith("/")) {
      path = `/${path}`
    }

    if (!path.startsWith("/media/")) {
      path = `/media${path}`
    }

    return `${API_BASE_URL}${path}`;
  }
}
