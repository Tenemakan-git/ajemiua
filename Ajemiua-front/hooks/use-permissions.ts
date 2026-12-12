"use client"

import { useEffect, useMemo, useState } from "react"
import { API_ENDPOINTS, getApiUrl, getAuthHeaders } from "@/configs/config"
import { authFetch } from "@/lib/api/auth-fetch"

export function usePermissions() {
  const [codes, setCodes] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchPermissions = async () => {
    return authFetch(getApiUrl(API_ENDPOINTS.USER_PERMISSIONS), {
      method: "GET",
      headers: getAuthHeaders(),
    })
  }

  const refresh = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const response = await fetchPermissions()

      if (!response.ok) {
        throw new Error("Erreur lors de la récupération des permissions")
      }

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
  }, [])

  const codeSet = useMemo(() => new Set(codes), [codes])

  const can = (code: string) => {
    return codeSet.has(code)
  }

  return { codes, isLoading, error, refresh, can }
}
