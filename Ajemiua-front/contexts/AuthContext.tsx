"use client"

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { api, destinationApresConnexion } from "@/lib/api"
import type { LoginCredentials, RegisterData, RegisterResponse, User } from "@/types"

interface AuthContextType {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  /** `rester` : garder la session après la fermeture du navigateur (« Rester connecté ») */
  login: (credentials: LoginCredentials, rester?: boolean) => Promise<void>
  register: (data: RegisterData) => Promise<RegisterResponse>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  // Session expirée (émis par le client HTTP quand le rafraîchissement échoue)
  useEffect(() => {
    const handler = () => {
      setUser(null)
      router.push("/authentification/login")
    }
    window.addEventListener("auth:logout", handler)
    return () => window.removeEventListener("auth:logout", handler)
  }, [router])

  // Au démarrage : on reprend la session enregistrée et on la vérifie auprès de l'API
  useEffect(() => {
    if (!api.auth.estConnecte()) {
      setIsLoading(false)
      return
    }
    setUser(api.auth.utilisateurStocke())
    api.auth
      .moi()
      .then(setUser)
      .catch(async () => {
        await api.auth.deconnexion()
        setUser(null)
      })
      .finally(() => setIsLoading(false))
  }, [])

  const login = useCallback(
    async (credentials: LoginCredentials, rester = true) => {
      const u = await api.auth.connexion(credentials, rester)
      setUser(u)
      // Mot de passe à changer d'abord, puis l'espace bureau pour qui a des droits, sinon Mon espace
      router.push(await destinationApresConnexion(u))
    },
    [router],
  )

  const logout = useCallback(async () => {
    await api.auth.deconnexion()
    setUser(null)
    router.push("/authentification/login")
  }, [router])

  const refreshUser = useCallback(async () => {
    try {
      setUser(await api.auth.moi())
    } catch {
      setUser(null)
    }
  }, [])

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register: api.auth.inscription,
    logout,
    refreshUser,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) throw new Error("useAuth doit être utilisé dans un AuthProvider")
  return context
}
