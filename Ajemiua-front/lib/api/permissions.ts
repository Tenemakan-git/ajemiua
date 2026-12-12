import { API_ENDPOINTS, getApiUrl, getAuthHeaders } from "@/configs/config"
import { authFetch } from "@/lib/api/auth-fetch"
import type { Permission, RolePermission } from "@/types"

export class PermissionsService {
  static async getPermissions(): Promise<Permission[]> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.PERMISSIONS), {
      method: "GET",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      throw new Error("Erreur lors de la récupération des permissions")
    }

    return await response.json()
  }

  static async createPermission(payload: Pick<Permission, "code" | "label"> & { description?: string }): Promise<Permission> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.PERMISSIONS), {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({
        code: payload.code,
        label: payload.label,
        description: payload.description ?? "",
      }),
    })

    if (!response.ok) {
      const errorBody = await response.json().catch(() => null)
      const detail = (errorBody?.detail || errorBody?.message) as string | undefined
      throw new Error(detail || "Erreur lors de la création de la permission")
    }

    return await response.json()
  }

  static async updatePermission(id: number, payload: Partial<Pick<Permission, "code" | "label" | "description">>): Promise<Permission> {
    const response = await authFetch(getApiUrl(`${API_ENDPOINTS.PERMISSIONS}${id}/`), {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    })

    if (!response.ok) {
      const errorBody = await response.json().catch(() => null)
      const detail = (errorBody?.detail || errorBody?.message) as string | undefined
      throw new Error(detail || "Erreur lors de la modification de la permission")
    }

    return await response.json()
  }

  static async deletePermission(id: number): Promise<void> {
    const response = await authFetch(getApiUrl(`${API_ENDPOINTS.PERMISSIONS}${id}/`), {
      method: "DELETE",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      const errorBody = await response.json().catch(() => null)
      const detail = (errorBody?.detail || errorBody?.message) as string | undefined
      throw new Error(detail || "Erreur lors de la suppression de la permission")
    }
  }

  static async getRolePermissions(): Promise<RolePermission[]> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.ROLE_PERMISSIONS), {
      method: "GET",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      throw new Error("Erreur lors de la récupération des permissions par rôle")
    }

    return await response.json()
  }

  static async assignPermissionToRole(roleId: number, permissionId: number): Promise<RolePermission> {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.ROLE_PERMISSIONS), {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ role: roleId, permission: permissionId }),
    })

    if (!response.ok) {
      const errorBody = await response.json().catch(() => null)
      const detail = (errorBody?.detail || errorBody?.message) as string | undefined
      throw new Error(detail || "Erreur lors de l'attribution de la permission")
    }

    return await response.json()
  }

  static async removeRolePermission(rolePermissionId: number): Promise<void> {
    const response = await authFetch(getApiUrl(`${API_ENDPOINTS.ROLE_PERMISSIONS}${rolePermissionId}/`), {
      method: "DELETE",
      headers: getAuthHeaders(),
    })

    if (!response.ok) {
      const errorBody = await response.json().catch(() => null)
      const detail = (errorBody?.detail || errorBody?.message) as string | undefined
      throw new Error(detail || "Erreur lors du retrait de la permission")
    }
  }
}
