import { getApiUrl, API_ENDPOINTS, saveTokens, removeTokens, getAuthHeaders, getRefreshToken } from '../../configs/config'
import type { LoginCredentials, RegisterData, AuthResponse, RegisterResponse, User, AdminAuthResponse } from '@/types'

// Service d'authentification
export class AuthService {
  private static handleSessionExpired() {
    removeTokens()

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth:logout', { detail: { reason: 'expired' } }))
      window.location.href = '/authentification/login'
    }
  }

  /**
   * Inscription d'un nouvel utilisateur
   * Note: L'inscription ne retourne plus de tokens, l'utilisateur doit être approuvé par un admin
   */
  static async register(data: RegisterData): Promise<RegisterResponse> {
    const response = await fetch(getApiUrl(API_ENDPOINTS.REGISTER), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Erreur lors de l\'inscription' }))
      throw new Error(error.detail || error.message || 'Erreur lors de l\'inscription')
    }

    const result: RegisterResponse = await response.json()
    return result
  }

  static async changePassword(payload: { old_password: string; new_password: string }): Promise<{ message: string }> {
    const response = await fetch(getApiUrl(API_ENDPOINTS.CHANGE_PASSWORD), {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: "Erreur lors du changement de mot de passe" }))
      const detail = (error?.detail || error?.message) as string | undefined
      throw new Error(detail || "Erreur lors du changement de mot de passe")
    }

    const result = (await response.json()) as { message: string }

    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("user")
      if (stored) {
        try {
          const parsed = JSON.parse(stored)
          localStorage.setItem(
            "user",
            JSON.stringify({
              ...parsed,
              password_changed: true,
            })
          )
        } catch {
          // ignore
        }
      }
    }

    return result
  }

  /**
   * Connexion d'un utilisateur
   * Vérifie si l'utilisateur est approuvé (is_member) avant de permettre la connexion
   */
  static async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await fetch(getApiUrl(API_ENDPOINTS.LOGIN), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Identifiants incorrects' }))
      const errorMessage = error.detail || error.message || 'Identifiants incorrects'
      
      // Vérifier si c'est une erreur d'approbation
      if (response.status === 403 && errorMessage.includes('validé')) {
        throw new Error('Votre compte n\'a pas encore été validé par l\'administrateur. Veuillez patienter.')
      }
      
      throw new Error(errorMessage)
    }

    const result: AuthResponse = await response.json()
    
    // Sauvegarder les tokens
    if (result.tokens) {
      saveTokens(result.tokens.access, result.tokens.refresh)
      
      // Sauvegarder les informations utilisateur
      const userData: User = {
        id: result.id!,
        matricule: result.matricule!,
        nom: result.nom!,
        prenom: result.prenom!,
        telephone: result.telephone!,
        email: result.email,
        date_joined: result.date_joined!,
        is_member: result.is_member ?? true,
        is_admin: result.is_admin ?? false,
        is_active: result.is_active ?? true,
        is_staff: result.is_staff ?? false,
        password_changed: (result as any).password_changed,
        roles: (result as any).roles,
      }
      localStorage.setItem('user', JSON.stringify(userData))
    }

    return result
  }

  /**
   * Connexion admin
   */
  static async adminLogin(credentials: LoginCredentials): Promise<AdminAuthResponse> {
    const response = await fetch(getApiUrl('/auth/admin/login/'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    })

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Identifiants incorrects' }))
      throw new Error(error.detail || error.message || 'Identifiants incorrects')
    }

    const result: AdminAuthResponse = await response.json()
    
    // Sauvegarder les tokens
    if (result.tokens) {
      saveTokens(result.tokens.access, result.tokens.refresh)
      
      // Sauvegarder les informations admin
      localStorage.setItem('user', JSON.stringify(result.admin))
    }

    return result
  }

  /**
   * Déconnexion d'un utilisateur
   */
  static async logout(): Promise<void> {
    const refreshToken = getRefreshToken()
    
    if (refreshToken) {
      try {
        await fetch(getApiUrl(API_ENDPOINTS.LOGOUT), {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ refresh: refreshToken }),
        })
      } catch (error) {
        console.error('Erreur lors de la déconnexion:', error)
      }
    }

    // Supprimer les tokens et les données utilisateur
    removeTokens()
  }

  /**
   * Rafraîchir le token d'accès
   */
  static async refreshToken(): Promise<string | null> {
    const refreshToken = getRefreshToken()
    
    if (!refreshToken) {
      return null
    }

    try {
      const response = await fetch(getApiUrl(API_ENDPOINTS.TOKEN_REFRESH), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh: refreshToken }),
      })

      if (!response.ok) {
        this.handleSessionExpired()
        return null
      }

      const data = await response.json()
      
      if (data.access) {
        localStorage.setItem('access_token', data.access)
        return data.access
      }

      return null
    } catch (error) {
      console.error('Erreur lors du rafraîchissement du token:', error)
      this.handleSessionExpired()
      return null
    }
  }

  /**
   * Obtenir les informations de l'utilisateur connecté
   */
  static async getUserInfo(): Promise<User> {
    const response = await fetch(getApiUrl(API_ENDPOINTS.USER_INFO), {
      method: 'GET',
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      if (response.status === 401) {
        // Token expiré, essayer de le rafraîchir
        const newToken = await this.refreshToken()
        if (newToken) {
          // Réessayer avec le nouveau token
          const retryResponse = await fetch(getApiUrl(API_ENDPOINTS.USER_INFO), {
            method: 'GET',
            headers: getAuthHeaders(),
          })
          
          if (!retryResponse.ok) {
            this.handleSessionExpired()
            throw new Error('Session expirée')
          }
          
          return await retryResponse.json()
        }

        this.handleSessionExpired()
        throw new Error('Session expirée')
      }
      
      this.handleSessionExpired()
      throw new Error('Erreur lors de la récupération des informations utilisateur')
    }

    return await response.json()
  }

  /**
   * Vérifier si l'utilisateur est connecté
   */
  static isAuthenticated(): boolean {
    if (typeof window === 'undefined') return false
    return !!localStorage.getItem('access_token')
  }

  /**
   * Obtenir l'utilisateur depuis le localStorage
   */
  static getStoredUser(): User | null {
    if (typeof window === 'undefined') return null
    const userStr = localStorage.getItem('user')
    if (!userStr) return null
    try {
      return JSON.parse(userStr)
    } catch {
      return null
    }
  }
}

