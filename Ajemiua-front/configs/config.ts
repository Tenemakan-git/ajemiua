// Configuration de l'API backend
const DEFAULT_API_HOST = typeof window !== 'undefined' ? window.location.hostname : 'localhost'

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
// En production (Vercel), NEXT_PUBLIC_API_BASE_URL doit pointer vers l'API NestJS hébergée sur Coolify

export const getPushPublicKey = (): string | null => {
  const g = globalThis as unknown as { __PUSH_PUBLIC_KEY__?: string }
  const v = g.__PUSH_PUBLIC_KEY__ || process.env.NEXT_PUBLIC_PUSH_PUBLIC_KEY || null
  return v ? String(v) : null
}

export const API_ENDPOINTS = {
  // Authentification
  REGISTER: '/register/',
  LOGIN: '/login/',
  LOGOUT: '/logout/',
  TOKEN_REFRESH: '/token/refresh/',
  USER_INFO: '/user/',
  USER_PERMISSIONS: '/user/permissions/',
  CHANGE_PASSWORD: '/change-password/',

  // Push (Firebase FCM)
  PUSH_REGISTER_TOKEN: '/push/register-token/',
  PUSH_UNREGISTER_TOKEN: '/push/unregister-token/',
  PUSH_TOPICS_SUBSCRIBE: '/push/topics/subscribe/',
  PUSH_TOPICS_UNSUBSCRIBE: '/push/topics/unsubscribe/',
  PUSH_TEST: '/push/test/',
  
  // Admin
  ADMIN_LOGIN: '/auth/admin/login/',
  ADMIN_USERS: '/auth/admin/users/',
  ADMIN_PENDING_USERS: '/auth/admin/users/pending/',
  ADMIN_APPROVED_USERS: '/auth/admin/users/approved/',
  ADMIN_USER_DETAIL: '/auth/admin/users/',
  ADMIN_APPROVE_USER: '/auth/admin/users/',
  ADMIN_DISAPPROVE_USER: '/auth/admin/users/',
  
  // API endpoints
  ACTUALITES: '/api/actualites/',
  EVENEMENTS: '/api/evenements/',
  INSCRIPTIONS_EVENEMENT: '/api/inscriptions-evenement/',
  RAPPEL_ISLAMIQUE: '/api/rappel-islamique/',
  RESSOURCE_ISLAMIQUE: '/api/ressourceislamique/',
  ARCHIVES: '/api/archives/',
  GALERIE: '/api/galerie/',
  PRAYER_TIMES: '/api/prayer-times/',
  PRAYER_SPACES: '/api/prayer-spaces/',
  ROLES: '/api/roles/',
  USER_ROLES: '/api/userroles/',
  PERMISSIONS: '/api/permissions/',
  ROLE_PERMISSIONS: '/api/role-permissions/',
  DASHBOARD_STATS: '/api/dashboard-stats/',
} as const

// Fonction pour obtenir l'URL complète
export const getApiUrl = (endpoint: string): string => {
  return `${API_BASE_URL}${endpoint}`
}

// Fonction pour obtenir le token d'accès depuis le localStorage
export const getAccessToken = (): string | null => {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('access_token')
}

// Fonction pour obtenir le refresh token depuis le localStorage
export const getRefreshToken = (): string | null => {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('refresh_token')
}

// Fonction pour sauvegarder les tokens
export const saveTokens = (accessToken: string, refreshToken: string): void => {
  if (typeof window === 'undefined') return
  localStorage.setItem('access_token', accessToken)
  localStorage.setItem('refresh_token', refreshToken)
}

// Fonction pour supprimer les tokens
export const removeTokens = (): void => {
  if (typeof window === 'undefined') return
  localStorage.removeItem('access_token')
  localStorage.removeItem('refresh_token')
  localStorage.removeItem('user')
}

// Fonction pour obtenir les headers avec authentification
export const getAuthHeaders = (): HeadersInit => {
  const token = getAccessToken()
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  }
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  
  return headers
}

// Fonction pour obtenir les headers pour les requêtes avec fichiers
export const getFormDataHeaders = (): HeadersInit => {
  const token = getAccessToken()
  const headers: HeadersInit = {}
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  
  return headers
}

