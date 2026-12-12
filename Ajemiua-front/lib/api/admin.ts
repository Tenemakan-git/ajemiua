import { getApiUrl, API_ENDPOINTS, getAuthHeaders, getFormDataHeaders } from '../../configs/config'
import { authFetch } from "@/lib/api/auth-fetch"
import type { User } from '@/types'

// Service pour les fonctionnalités admin
export class AdminService {
  /**
   * Obtenir la liste de tous les utilisateurs
   */
  static async getAllUsers(isMember?: boolean): Promise<User[]> {
    const baseUrl = getApiUrl('/auth/admin/users/')
    const url = isMember !== undefined 
      ? `${baseUrl}?is_member=${isMember}`
      : baseUrl
    
    const response = await authFetch(url, {
      method: 'GET',
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des utilisateurs')
    }

    return await response.json()
  }

  /**
   * Obtenir la liste des utilisateurs en attente d'approbation
   */
  static async getPendingUsers(): Promise<User[]> {
    const response = await authFetch(getApiUrl('/auth/admin/users/pending/'), {
      method: 'GET',
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des utilisateurs en attente')
    }

    return await response.json()
  }

  /**
   * Obtenir la liste des utilisateurs approuvés
   */
  static async getApprovedUsers(): Promise<User[]> {
    const response = await authFetch(getApiUrl('/auth/admin/users/approved/'), {
      method: 'GET',
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des utilisateurs approuvés')
    }

    return await response.json()
  }

  /**
   * Obtenir les détails d'un utilisateur
   */
  static async getUserDetail(userId: number): Promise<User> {
    const response = await authFetch(getApiUrl(`/auth/admin/users/${userId}/`), {
      method: 'GET',
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des détails de l\'utilisateur')
    }

    return await response.json()
  }

  /**
   * Approuver un utilisateur
   */
  static async approveUser(userId: number): Promise<{ message: string; user: User }> {
    const response = await authFetch(getApiUrl(`/auth/admin/users/${userId}/approve/`), {
      method: 'PATCH',
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Erreur lors de l\'approbation' }))
      throw new Error(error.detail || error.message || 'Erreur lors de l\'approbation')
    }

    return await response.json()
  }

  /**
   * Désapprouver un utilisateur
   */
  static async disapproveUser(userId: number): Promise<{ message: string; user: User }> {
    const response = await authFetch(getApiUrl(`/auth/admin/users/${userId}/disapprove/`), {
      method: 'PATCH',
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Erreur lors de la désapprobation' }))
      throw new Error(error.detail || error.message || 'Erreur lors de la désapprobation')
    }

    return await response.json()
  }

  static async deleteUser(userId: number): Promise<void> {
    const response = await authFetch(getApiUrl(`/auth/admin/users/${userId}/`), {
      method: 'DELETE',
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      throw new Error("Erreur lors de la suppression de l'utilisateur")
    }
  }

  static async updateUser(
    userId: number,
    payload: Partial<Pick<User, "nom" | "prenom" | "telephone" | "filiere" | "genre" | "is_member">> & { roles_ids?: number[] }
  ): Promise<User> {
    const response = await authFetch(getApiUrl(`/auth/admin/users/${userId}/`), {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la modification de l'utilisateur" }))

      const detail = (error?.detail || error?.message) as string | undefined
      if (detail) {
        throw new Error(detail)
      }

      if (error && typeof error === "object") {
        const fieldMessages = Object.entries(error)
          .map(([key, value]) => {
            if (Array.isArray(value)) return `${key}: ${value.join(", ")}`
            if (typeof value === "string") return `${key}: ${value}`
            return `${key}: ${JSON.stringify(value)}`
          })
          .join(" | ")

        if (fieldMessages) {
          throw new Error(fieldMessages)
        }
      }

      throw new Error("Erreur lors de la modification de l'utilisateur")
    }

    return await response.json()
  }

  static async createUser(payload: {
    nom: string
    prenom: string
    telephone: string
    filiere?: string
    genre?: "M" | "F" | ""
    default_password?: string
    matricule?: string
  }): Promise<{ user: User; credentials: { matricule: string; password: string } }> {
    const response = await authFetch(getApiUrl('/auth/admin/users/'), {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de la création de l'utilisateur" }))

      const detail = (error?.detail || error?.message) as string | undefined
      if (detail) {
        throw new Error(detail)
      }

      if (error && typeof error === 'object') {
        const fieldMessages = Object.entries(error)
          .map(([key, value]) => {
            if (Array.isArray(value)) return `${key}: ${value.join(', ')}`
            if (typeof value === 'string') return `${key}: ${value}`
            return `${key}: ${JSON.stringify(value)}`
          })
          .join(' | ')

        if (fieldMessages) {
          throw new Error(fieldMessages)
        }
      }

      throw new Error("Erreur lors de la création de l'utilisateur")
    }

    return await response.json()
  }

  static async importUsers(file: File, options?: { default_password?: string }):
    Promise<{
      message: string
      created_count: number
      error_count: number
      created: { user: User; credentials: { matricule: string; password: string } }[]
      errors: { row: number; detail: string }[]
    }> {
    const formData = new FormData()
    formData.append('file', file)
    if (options?.default_password) {
      formData.append('default_password', options.default_password)
    }

    const response = await authFetch(getApiUrl('/auth/admin/users/import-excel/'), {
      method: 'POST',
      headers: getFormDataHeaders(),
      body: formData,
    })

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ detail: "Erreur lors de l'importation" }))

      const baseMessage = (error?.detail || error?.message || "Erreur lors de l'importation") as string
      const rowErrors = Array.isArray(error?.errors) ? (error.errors as { row: number; detail: string }[]) : []
      const firstErrors = rowErrors
        .slice(0, 3)
        .map((e) => `Ligne ${e.row}: ${e.detail}`)
        .join(' | ')

      throw new Error(firstErrors ? `${baseMessage} | ${firstErrors}` : baseMessage)
    }

    return await response.json()
  }
}

