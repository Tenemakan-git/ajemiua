import { getAccessToken, removeTokens } from "@/configs/config"
import { AuthService } from "@/lib/api/auth"

type AuthFetchOptions = {
  retryOn401?: boolean
}

export async function authFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
  options: AuthFetchOptions = {},
): Promise<Response> {
  const retryOn401 = options.retryOn401 ?? true

  const token = getAccessToken()
  const headers: HeadersInit = {
    ...(init.headers || {}),
  }

  if (token && !(headers as any)?.Authorization && !(headers as any)?.authorization) {
    ;(headers as any).Authorization = `Bearer ${token}`
  }

  const doFetch = () => fetch(input, { ...init, headers })

  let response = await doFetch()

  if (retryOn401 && response.status === 401) {
    const newToken = await AuthService.refreshToken()
    if (newToken) {
      ;(headers as any).Authorization = `Bearer ${newToken}`
      response = await doFetch()
    }
  }

  if (response.status === 401) {
    removeTokens()

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("auth:logout", { detail: { reason: "expired" } }))
      window.location.href = "/authentification/login"
    }
  }

  return response
}
