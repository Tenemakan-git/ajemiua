// Types pour l'authentification et les utilisateurs
export type UserRole = "admin" | "moderator" | "member"

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  joinDate: Date
  avatar?: string
  phone?: string
  isActive: boolean
}

export interface AuthContextType {
  user: User | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  setUser: (user: User | null) => void
}
