/**
 * Rôles et permissions (RBAC).
 * Le rôle `admin` ne peut être ni renommé ni supprimé : l'API le refuse.
 */
import type { Permission, Role, RolePermission, UserRole } from "@/types"
import { crud, http, liste } from "./client"

const rolesCrud = crud<Role, { type: string; description?: string }>("/api/roles/", "les rôles")
export const roles = {
  lister: () => rolesCrud.lister({ auth: "oui" }),
  creer: (type: string, description?: string) => rolesCrud.creer({ type, description }),
  /** Nom et description (le rôle admin garde son nom) */
  renommer: (id: number, type: string, description?: string) => rolesCrud.modifier(id, { type, description }),
  supprimer: rolesCrud.supprimer,
}

/** Qui a quel rôle (/api/userroles/) */
export const attributions = {
  lister: () => liste<UserRole>("/api/userroles/", { auth: "oui" }),
  /** Donne le rôle à un membre (pas à soi-même) */
  attribuer: (user: number, role: number) =>
    http.post<UserRole>("/api/userroles/", { user, role }, { auth: "oui", messageParDefaut: "Impossible d'attribuer le rôle." }),
  /** `lien` est l'id renvoyé par lister() */
  retirer: (lien: number) => http.delete(`/api/userroles/${lien}/`, { auth: "oui", messageParDefaut: "Impossible de retirer le rôle." }),
}

const permissionsCrud = crud<Permission, Pick<Permission, "code" | "label"> & { description?: string }, Partial<Pick<Permission, "code" | "label" | "description">>>(
  "/api/permissions/",
  "les permissions",
)
export const permissions = {
  ...permissionsCrud,
  lister: () => permissionsCrud.lister({ auth: "oui" }),
}

/** Permissions accordées à chaque rôle (/api/role-permissions/) */
export const permissionsDesRoles = {
  lister: () => liste<RolePermission>("/api/role-permissions/", { auth: "oui" }),
  accorder: (role: number, permission: number) =>
    http.post<RolePermission>("/api/role-permissions/", { role, permission }, { auth: "oui", messageParDefaut: "Impossible d'accorder la permission." }),
  retirer: (lien: number) =>
    http.delete(`/api/role-permissions/${lien}/`, { auth: "oui", messageParDefaut: "Impossible de retirer la permission." }),
}
