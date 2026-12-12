"use client"

import { useEffect, useMemo, useState } from "react"
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"
import { API_ENDPOINTS, getApiUrl, getAuthHeaders } from "@/configs/config"
import { authFetch } from "@/lib/api/auth-fetch"
import { PermissionsService } from "@/lib/api/permissions"
import type { Permission, Role, RolePermission } from "@/types"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, Pencil } from "lucide-react"

const ALLOWED_RBAC_ROLES = new Set(["admin", "bureau", "moderateur"])

function normalizeRoleName(v: string) {
  return (v || "").trim().toLowerCase()
}

export default function PermissionsPage() {
  const { user } = useAuth()
  const { toast } = useToast()

  const [roles, setRoles] = useState<Role[]>([])
  const [permissions, setPermissions] = useState<Permission[]>([])
  const [rolePermissions, setRolePermissions] = useState<RolePermission[]>([])

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [activeTab, setActiveTab] = useState("matrix")

  const [selectedRoleId, setSelectedRoleId] = useState<string>("")
  const [permSearch, setPermSearch] = useState("")

  const [crudSearch, setCrudSearch] = useState("")

  const [pendingKeys, setPendingKeys] = useState<Set<string>>(new Set())
  const [isBulkUpdating, setIsBulkUpdating] = useState(false)

  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [editPermission, setEditPermission] = useState<Permission | null>(null)
  const [editForm, setEditForm] = useState({ code: "", label: "", description: "" })

  const canManage = useMemo(() => {
    const userRoles = user?.roles || []
    const normalized = userRoles
      .map((r) => {
        if (typeof r === "number") {
          const found = roles.find((x) => x.id === r)
          return normalizeRoleName(found?.type || "")
        }
        return normalizeRoleName(r.type)
      })
      .filter(Boolean)

    return normalized.some((r) => ALLOWED_RBAC_ROLES.has(r))
  }, [user?.roles, roles])

  const rolePermissionMap = useMemo(() => {
    const map = new Map<string, RolePermission>()
    for (const rp of rolePermissions) {
      map.set(`${rp.role}:${rp.permission}`, rp)
    }
    return map
  }, [rolePermissions])

  const filteredPermissions = useMemo(() => {
    const q = permSearch.trim().toLowerCase()
    if (!q) return permissions
    return permissions.filter((p) => {
      return (
        p.code.toLowerCase().includes(q) ||
        p.label.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q)
      )
    })
  }, [permissions, permSearch])

  const filteredCrudPermissions = useMemo(() => {
    const q = crudSearch.trim().toLowerCase()
    if (!q) return permissions
    return permissions.filter((p) => {
      return (
        p.code.toLowerCase().includes(q) ||
        p.label.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q)
      )
    })
  }, [crudSearch, permissions])

  const selectedRole = useMemo(() => {
    if (!selectedRoleId) return null
    const id = Number(selectedRoleId)
    if (Number.isNaN(id)) return null
    return roles.find((r) => r.id === id) || null
  }, [roles, selectedRoleId])

  const selectedRolePermissionIds = useMemo(() => {
    const id = Number(selectedRoleId)
    if (!selectedRoleId || Number.isNaN(id)) return new Set<number>()
    const ids = new Set<number>()
    for (const rp of rolePermissions) {
      if (rp.role === id) ids.add(rp.permission)
    }
    return ids
  }, [rolePermissions, selectedRoleId])

  const permissionsByModule = useMemo(() => {
    const entries = filteredPermissions
      .slice()
      .sort((a, b) => a.code.localeCompare(b.code))
      .map((p) => {
        const module = (p.code.split(":")[0] || "Divers").trim() || "Divers"
        return { module, permission: p }
      })

    const map = new Map<string, Permission[]>()
    for (const e of entries) {
      const list = map.get(e.module) || []
      list.push(e.permission)
      map.set(e.module, list)
    }

    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [filteredPermissions])

  const fetchRoles = async () => {
    const response = await authFetch(getApiUrl(API_ENDPOINTS.ROLES), {
      method: "GET",
      headers: getAuthHeaders(),
    })
    if (!response.ok) throw new Error("Erreur lors de la récupération des rôles")
    return (await response.json()) as Role[]
  }

  const fetchAll = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const [rolesData, permsData, rolePermsData] = await Promise.all([
        fetchRoles(),
        PermissionsService.getPermissions(),
        PermissionsService.getRolePermissions(),
      ])

      setRoles(rolesData)
      setPermissions(permsData)
      setRolePermissions(rolePermsData)

      if (!selectedRoleId && rolesData.length > 0) {
        setSelectedRoleId(String(rolesData[0].id))
      }
    } catch (err: any) {
      setError(err.message || "Erreur lors du chargement")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!user) return
    fetchAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const handleToggleRolePermission = async (roleId: number, permissionId: number) => {
    const key = `${roleId}:${permissionId}`
    const existing = rolePermissionMap.get(key)

    try {
      setPendingKeys((prev) => {
        const next = new Set(prev)
        next.add(key)
        return next
      })
      if (existing) {
        await PermissionsService.removeRolePermission(existing.id)
        setRolePermissions((prev) => prev.filter((x) => x.id !== existing.id))
      } else {
        const created = await PermissionsService.assignPermissionToRole(roleId, permissionId)
        setRolePermissions((prev) => [...prev, created])
      }
    } catch (err: any) {
      toast({
        title: "Erreur",
        description: err.message || "Erreur lors de la mise à jour",
        variant: "destructive",
      })
    } finally {
      setPendingKeys((prev) => {
        const next = new Set(prev)
        next.delete(key)
        return next
      })
    }
  }

  const applyBulk = async (targetEnabled: boolean, perms: Permission[]) => {
    if (!selectedRoleId) return
    const roleId = Number(selectedRoleId)
    if (Number.isNaN(roleId)) return
    if (perms.length === 0) return

    try {
      setIsBulkUpdating(true)
      const toProcess = perms.filter((p) => {
        const enabled = rolePermissionMap.has(`${roleId}:${p.id}`)
        return targetEnabled ? !enabled : enabled
      })

      if (toProcess.length === 0) {
        toast({
          title: "Aucun changement",
          description: "Tout est déjà à jour pour ce filtre.",
        })
        return
      }

      const label = targetEnabled ? "Attribution" : "Retrait"
      toast({
        title: `${label} en cours`,
        description: `${toProcess.length} permission(s)`,
      })

      for (const p of toProcess) {
        const key = `${roleId}:${p.id}`
        setPendingKeys((prev) => {
          const next = new Set(prev)
          next.add(key)
          return next
        })

        try {
          const existing = rolePermissionMap.get(key)
          if (targetEnabled) {
            if (!existing) {
              const created = await PermissionsService.assignPermissionToRole(roleId, p.id)
              setRolePermissions((prev) => [...prev, created])
            }
          } else {
            if (existing) {
              await PermissionsService.removeRolePermission(existing.id)
              setRolePermissions((prev) => prev.filter((x) => x.id !== existing.id))
            }
          }
        } finally {
          setPendingKeys((prev) => {
            const next = new Set(prev)
            next.delete(key)
            return next
          })
        }
      }
    } catch (err: any) {
      toast({
        title: "Action échouée",
        description: err.message || "Erreur lors de la mise à jour",
        variant: "destructive",
      })
    } finally {
      setIsBulkUpdating(false)
    }
  }

  const openEdit = (p: Permission) => {
    setEditPermission(p)
    setEditForm({ code: p.code, label: p.label, description: p.description || "" })
    setIsEditOpen(true)
  }

  const handleEdit = async () => {
    if (!editPermission) return

    const code = editForm.code.trim()
    const label = editForm.label.trim()

    if (!code || !label) {
      toast({
        title: "Champ requis",
        description: "Le code et le libellé sont requis.",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSubmitting(true)
      const updated = await PermissionsService.updatePermission(editPermission.id, {
        code,
        label,
        description: editForm.description,
      })
      setPermissions((prev) => prev.map((x) => (x.id === updated.id ? updated : x)).sort((a, b) => a.code.localeCompare(b.code)))
      setIsEditOpen(false)
      setEditPermission(null)
      setEditForm({ code: "", label: "", description: "" })
      toast({ title: "Permission modifiée", description: "La permission a été modifiée avec succès." })
    } catch (err: any) {
      toast({
        title: "Modification échouée",
        description: err.message || "Erreur lors de la modification",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }


  if (!user) {
    return (
      <DashboardLayout>
        <div className="p-4 md:p-6 lg:p-8" />
      </DashboardLayout>
    )
  }

  if (!canManage) {
    return (
      <DashboardLayout>
        <div className="p-4 md:p-6 lg:p-8">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 text-center">
            <p className="text-amber-800 font-semibold">Accès refusé</p>
            <p className="text-amber-700 text-sm mt-2">Vous n'avez pas les permissions pour accéder à cette page.</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="p-4 md:p-6 lg:p-8">
        <div className="mb-6 md:mb-8 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-ajemiua-primary">Gestion des permissions</h1>
            <p className="text-ajemiua-muted-foreground text-sm md:text-base">Gérez les permissions et leur attribution aux rôles.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={fetchAll} disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Actualisation...
                </>
              ) : (
                "Actualiser"
              )}
            </Button>
          </div>
        </div>

        {error && !isLoading && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-center mb-6">
            <p className="text-amber-800">{error}</p>
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-ajemiua-primary" />
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="matrix">Matrice rôle → permissions</TabsTrigger>
              <TabsTrigger value="crud">Permissions (CRUD)</TabsTrigger>
            </TabsList>

            <TabsContent value="matrix">
              <div className="bg-white rounded-lg shadow p-4 md:p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Rôle</Label>
                    <Select value={selectedRoleId} onValueChange={setSelectedRoleId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choisir un rôle" />
                      </SelectTrigger>
                      <SelectContent>
                        {roles.map((r) => (
                          <SelectItem key={r.id} value={String(r.id)}>
                            {r.type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="perm_search">Recherche permission</Label>
                    <Input
                      id="perm_search"
                      value={permSearch}
                      onChange={(e) => setPermSearch(e.target.value)}
                      placeholder="code, label, description..."
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-sm text-gray-600">
                    <span className="font-medium text-gray-900">{selectedRole ? selectedRole.type : "Rôle"}</span>
                    <span className="mx-2">·</span>
                    <span>{selectedRolePermissionIds.size} activée(s)</span>
                    <span className="mx-2">·</span>
                    <span>{filteredPermissions.length} affichée(s)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={!selectedRoleId || isBulkUpdating || filteredPermissions.length === 0}
                      onClick={() => applyBulk(true, filteredPermissions)}
                    >
                      Tout activer (filtre)
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={!selectedRoleId || isBulkUpdating || filteredPermissions.length === 0}
                      onClick={() => applyBulk(false, filteredPermissions)}
                    >
                      Tout désactiver (filtre)
                    </Button>
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 overflow-hidden">
                  <div className="max-h-[60vh] overflow-auto">
                    <table className="w-full min-w-[840px]">
                      <thead className="bg-ajemiua-muted border-b border-gray-200 sticky top-0 z-10">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Permission</th>
                          <th className="px-4 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Description</th>
                          <th className="px-4 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Activée</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {filteredPermissions.length === 0 ? (
                          <tr>
                            <td colSpan={3} className="px-6 py-10 text-center text-gray-500">
                              Aucune permission
                            </td>
                          </tr>
                        ) : (
                          permissionsByModule.map(([module, perms]) => {
                            const roleIdNum = selectedRoleId ? Number(selectedRoleId) : NaN
                            const isRoleOk = Boolean(selectedRoleId && !Number.isNaN(roleIdNum))
                            const enabledCount = isRoleOk
                              ? perms.filter((p) => rolePermissionMap.has(`${roleIdNum}:${p.id}`)).length
                              : 0

                            return (
                              <>
                                <tr key={`group:${module}`} className="bg-gray-50">
                                  <td className="px-4 py-3 text-xs md:text-sm font-semibold text-gray-900" colSpan={2}>
                                    {module}
                                    <span className="ml-2 text-xs text-gray-600">({enabledCount}/{perms.length})</span>
                                  </td>
                                  <td className="px-4 py-3 text-xs md:text-sm">
                                    <div className="flex items-center gap-2">
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={!selectedRoleId || isBulkUpdating || perms.length === 0}
                                        onClick={() => applyBulk(true, perms)}
                                      >
                                        Tout activer
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={!selectedRoleId || isBulkUpdating || perms.length === 0}
                                        onClick={() => applyBulk(false, perms)}
                                      >
                                        Tout désactiver
                                      </Button>
                                    </div>
                                  </td>
                                </tr>

                                {perms.map((p, idx) => {
                                  const enabled = isRoleOk ? rolePermissionMap.has(`${roleIdNum}:${p.id}`) : false
                                  const pending = isRoleOk ? pendingKeys.has(`${roleIdNum}:${p.id}`) : false
                                  const rowClass = idx % 2 === 0 ? "bg-white" : "bg-gray-50/40"

                                  return (
                                    <tr key={p.id} className={`${rowClass} hover:bg-gray-50`}>
                                      <td className="px-4 py-4 text-xs md:text-sm font-medium text-gray-900">
                                        <div className="flex flex-col">
                                          <span className="truncate" title={p.code}>
                                            {p.code}
                                          </span>
                                          <span className="text-xs text-gray-600 truncate" title={p.label}>
                                            {p.label}
                                          </span>
                                        </div>
                                      </td>
                                      <td className="px-4 py-4 text-xs md:text-sm text-gray-600">
                                        <span className="block truncate" title={p.description || ""}>
                                          {p.description || "—"}
                                        </span>
                                      </td>
                                      <td className="px-4 py-4 text-xs md:text-sm">
                                        <Switch
                                          checked={enabled}
                                          onCheckedChange={() => {
                                            if (!selectedRoleId) return
                                            handleToggleRolePermission(Number(selectedRoleId), p.id)
                                          }}
                                          disabled={!selectedRoleId || pending || isBulkUpdating}
                                        />
                                      </td>
                                    </tr>
                                  )
                                })}
                              </>
                            )
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="crud">
              <div className="bg-white rounded-lg shadow p-4 md:p-6 space-y-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div className="space-y-2 w-full sm:max-w-md">
                    <Label htmlFor="crud_search">Recherche</Label>
                    <Input
                      id="crud_search"
                      value={crudSearch}
                      onChange={(e) => setCrudSearch(e.target.value)}
                      placeholder="code, label, description..."
                    />
                  </div>
                  <div className="text-sm text-gray-600">
                    {filteredCrudPermissions.length} permission(s)
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 overflow-hidden">
                  <div className="max-h-[60vh] overflow-auto">
                    <table className="w-full min-w-[840px]">
                      <thead className="bg-ajemiua-muted border-b border-gray-200 sticky top-0 z-10">
                        <tr>
                          <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Code</th>
                          <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Libellé</th>
                          <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Description</th>
                          <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {filteredCrudPermissions.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-6 py-10 text-center text-gray-500">
                              Aucune permission
                            </td>
                          </tr>
                        ) : (
                          filteredCrudPermissions
                            .slice()
                            .sort((a, b) => a.code.localeCompare(b.code))
                            .map((p, idx) => (
                              <tr key={p.id} className={`${idx % 2 === 0 ? "bg-white" : "bg-gray-50/40"} hover:bg-gray-50`}>
                                <td className="px-4 md:px-6 py-4 text-xs md:text-sm font-medium text-gray-900">
                                  <span className="block truncate" title={p.code}>
                                    {p.code}
                                  </span>
                                </td>
                                <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-700">
                                  <span className="block truncate" title={p.label}>
                                    {p.label}
                                  </span>
                                </td>
                                <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">
                                  <span className="block truncate" title={p.description || ""}>
                                    {p.description || "—"}
                                  </span>
                                </td>
                                <td className="px-4 md:px-6 py-4 text-xs md:text-sm">
                                  <div className="flex items-center gap-2">
                                    <Button type="button" variant="outline" size="sm" onClick={() => openEdit(p)}>
                                      <Pencil className="w-4 h-4 mr-2" />
                                      Modifier
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        )}

        <Dialog
          open={isEditOpen}
          onOpenChange={(open) => {
            setIsEditOpen(open)
            if (!open) {
              setEditPermission(null)
              setEditForm({ code: "", label: "", description: "" })
            }
          }}
        >
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Modifier une permission</DialogTitle>
            </DialogHeader>

            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="perm_code_edit">Code</Label>
                <Input
                  id="perm_code_edit"
                  value={editForm.code}
                  onChange={(e) => setEditForm((p) => ({ ...p, code: e.target.value }))}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="perm_label_edit">Libellé</Label>
                <Input
                  id="perm_label_edit"
                  value={editForm.label}
                  onChange={(e) => setEditForm((p) => ({ ...p, label: e.target.value }))}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="perm_desc_edit">Description</Label>
                <Textarea
                  id="perm_desc_edit"
                  value={editForm.description}
                  onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsEditOpen(false)
                  setEditPermission(null)
                  setEditForm({ code: "", label: "", description: "" })
                }}
                disabled={isSubmitting}
              >
                Annuler
              </Button>
              <Button type="button" onClick={handleEdit} disabled={isSubmitting || !editPermission}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Enregistrement...
                  </>
                ) : (
                  "Enregistrer"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  )
}
