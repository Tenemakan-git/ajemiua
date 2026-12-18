"use client"

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { AuthService } from '@/lib/api/auth'
import type { User, LoginCredentials, RegisterData, RegisterResponse } from '@/types'
import { useRouter } from 'next/navigation'
import { destinationApresConnexion } from '@/lib/api/membre'

interface AuthContextType {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (credentials: LoginCredentials) => Promise<void>
  register: (data: RegisterData) => Promise<RegisterResponse>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    if (typeof window === 'undefined') return

    const handler = () => {
      setUser(null)
      router.push('/authentification/login')
    }

    window.addEventListener('auth:logout', handler as EventListener)
    return () => {
      window.removeEventListener('auth:logout', handler as EventListener)
    }
  }, [router])

  // Charger l'utilisateur au démarrage
  useEffect(() => {
    const loadUser = async () => {
      try {
        const storedUser = AuthService.getStoredUser()
        if (storedUser && AuthService.isAuthenticated()) {
          // Optionnel: vérifier que le token est toujours valide et récupérer les infos à jour
          try {
            const userData = await AuthService.getUserInfo()
            const completeUser: User = {
              ...userData,
              is_member: userData.is_member ?? false,
              is_admin: userData.is_admin ?? false,
              is_active: userData.is_active ?? true,
              is_staff: userData.is_staff ?? false,
              password_changed: (userData as any).password_changed,
            }
            setUser(completeUser)
            localStorage.setItem('user', JSON.stringify(completeUser))
          } catch {
            // Token invalide, déconnecter
            await AuthService.logout()
            setUser(null)
          }
        }
      } catch (error) {
        console.error('Erreur lors du chargement de l\'utilisateur:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadUser()
  }, [])

  const login = async (credentials: LoginCredentials) => {
    try {
      const response = await AuthService.login(credentials)
      const userData: User = {
        id: response.id!,
        matricule: response.matricule!,
        nom: response.nom!,
        prenom: response.prenom!,
        filiere: response.filiere,
        genre: response.genre,
        telephone: response.telephone!,
        email: response.email,
        date_joined: response.date_joined!,
        is_member: response.is_member ?? true,
        is_admin: response.is_admin ?? false,
        is_active: response.is_active ?? true,
        is_staff: response.is_staff ?? false,
        password_changed: (response as any).password_changed,
        roles: (response as any).roles,
      }
      setUser(userData)
      const mustChange = (response as any).password_change_required === true || userData.password_changed === false
      // Mot de passe à changer d'abord, puis l'espace bureau pour qui a des droits, sinon Mon espace
      router.push(await destinationApresConnexion({ ...userData, password_changed: mustChange ? false : userData.password_changed }))
    } catch (error) {
      throw error
    }
  }

  const register = async (data: RegisterData) => {
    try {
      const response = await AuthService.register(data)
      // L'inscription ne retourne plus de tokens, juste un message
      // L'utilisateur doit attendre l'approbation de l'admin
      // Ne pas rediriger vers le dashboard, mais afficher un message de succès
      return response
    } catch (error) {
      throw error
    }
  }

  const logout = async () => {
    try {
      await AuthService.logout()
      setUser(null)
      router.push('/authentification/login')
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error)
      // Déconnecter quand même localement
      setUser(null)
    }
  }

  const refreshUser = async () => {
    try {
      const userData = await AuthService.getUserInfo()
      // S'assurer que tous les champs sont présents
      const completeUser: User = {
        ...userData,
        is_member: userData.is_member ?? false,
        is_admin: userData.is_admin ?? false,
        is_active: userData.is_active ?? true,
        is_staff: userData.is_staff ?? false,
        password_changed: (userData as any).password_changed,
      }
      setUser(completeUser)
      localStorage.setItem('user', JSON.stringify(completeUser))
    } catch (error) {
      console.error('Erreur lors du rafraîchissement de l\'utilisateur:', error)
      setUser(null)
    }
  }

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    refreshUser,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

