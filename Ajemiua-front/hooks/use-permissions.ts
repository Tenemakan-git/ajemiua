"use client"

import { createContext, createElement, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { API_ENDPOINTS, getApiUrl, getAuthHeaders } from "@/configs/config"
import { authFetch } from "@/lib/api/auth-fetch"
import { useAuth } from "@/contexts/AuthContext"

export interface Permissions {
  codes: string[]
  isLoading: boolean
  error: string | null
  refresh: () => Promise<void>
  can: (code: string) => boolean
}

/** Charge les codes de permission de l'utilisateur connecté (rien si `actif` est faux). */
function useChargerPermissions(actif: boolean): Permissions {
  const [codes, setCodes] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(actif)
  const [error, setError] = useState<string | null>(null)

  const refresh = async () => {
    if (!actif) return
    try {
      setIsLoading(true)
      setError(null)
      const response = await authFetch(getApiUrl(API_ENDPOINTS.USER_PERMISSIONS), {
        method: "GET",
        headers: getAuthHeaders(),
      })
      if (!response.ok) throw new Error("Erreur lors de la récupération des permissions")
      const data = (await response.json()) as string[]
      setCodes(Array.isArray(data) ? data : [])
    } catch (err: any) {
      setError(err?.message || "Erreur lors de la récupération des permissions")
      setCodes([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actif])

  const codeSet = useMemo(() => new Set(codes), [codes])
  return { codes, isLoading, error, refresh, can: (code: string) => codeSet.has(code) }
}

const ContextePermissions = createContext<Permissions | null>(null)

/** Charge les permissions une seule fois pour toute la coque du bureau. */
export function PermissionsProvider({ children }: { children: ReactNode }) {
  const permissions = useChargerPermissions(true)
  const { user } = useAuth()
  // Un administrateur a tous les droits, comme côté API
  const valeur = useMemo<Permissions>(
    () => (user?.is_admin ? { ...permissions, can: () => true } : permissions),
    [permissions, user?.is_admin],
  )
  return createElement(ContextePermissions.Provider, { value: valeur }, children)
}

/** Permissions de l'utilisateur : celles de la coque du bureau si elle existe, sinon chargées ici. */
export function usePermissions(): Permissions {
  const partagees = useContext(ContextePermissions)
  const locales = useChargerPermissions(!partagees)
  return partagees ?? locales
}
