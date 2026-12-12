"use client"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { API_ENDPOINTS, getApiUrl, getAuthHeaders } from "@/configs/config"
import { authFetch } from "@/lib/api/auth-fetch"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/contexts/AuthContext"
import type { Role } from "@/types"
import { Loader2, Plus, Pencil, Trash2 } from "lucide-react"
import { useEffect, useState } from "react"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"

export default function RolesPage() {
  const { user } = useAuth()
  const { toast } = useToast()

  const [roles, setRoles] = useState<Role[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const [createType, setCreateType] = useState("")
  const [editRole, setEditRole] = useState<Role | null>(null)
  const [editType, setEditType] = useState("")

  const fetchRoles = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const response = await authFetch(getApiUrl(API_ENDPOINTS.ROLES), {
        method: "GET",
        headers: getAuthHeaders(),
      })

      if (!response.ok) {
        throw new Error("Erreur lors de la récupération des rôles")
      }

      const data = (await response.json()) as Role[]
      setRoles(data)
    } catch (err: any) {
      setError(err.message || "Erreur lors du chargement des rôles")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (user?.is_admin) {
      fetchRoles()
    } else {
      setError("Vous n'avez pas les permissions pour accéder à cette page")
      setIsLoading(false)
    }
  }, [user])

  const handleCreate = async () => {
    const type = createType.trim()
    if (!type) {
      toast({
        title: "Champ requis",
        description: "Veuillez saisir le nom du rôle.",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSubmitting(true)

      const response = await authFetch(getApiUrl(API_ENDPOINTS.ROLES), {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ type }),
      })

      if (!response.ok) {
        const errorBody = await response.json().catch(() => null)
        const detail = (errorBody?.detail || errorBody?.message) as string | undefined
        throw new Error(detail || "Erreur lors de la création du rôle")
      }

      toast({
        title: "Rôle créé",
        description: `Le rôle "${type}" a été créé avec succès.`,
      })

      setIsCreateOpen(false)
      setCreateType("")
      await fetchRoles()
    } catch (err: any) {
      toast({
        title: "Création échouée",
        description: err.message || "Erreur lors de la création du rôle",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const openEdit = (role: Role) => {
    setEditRole(role)
    setEditType(role.type)
    setIsEditOpen(true)
  }

  const handleEdit = async () => {
    if (!editRole) return

    const type = editType.trim()
    if (!type) {
      toast({
        title: "Champ requis",
        description: "Veuillez saisir le nom du rôle.",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSubmitting(true)

      const response = await authFetch(getApiUrl(`${API_ENDPOINTS.ROLES}${editRole.id}/`), {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify({ type }),
      })

      if (!response.ok) {
        const errorBody = await response.json().catch(() => null)
        const detail = (errorBody?.detail || errorBody?.message) as string | undefined
        throw new Error(detail || "Erreur lors de la modification du rôle")
      }

      toast({
        title: "Rôle modifié",
        description: "Le rôle a été modifié avec succès.",
      })

      setIsEditOpen(false)
      setEditRole(null)
      setEditType("")
      await fetchRoles()
    } catch (err: any) {
      toast({
        title: "Modification échouée",
        description: err.message || "Erreur lors de la modification du rôle",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (role: Role) => {
    setDeleteTarget(role)
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return

    try {
      setIsDeleting(true)
      const response = await authFetch(getApiUrl(`${API_ENDPOINTS.ROLES}${deleteTarget.id}/`), {
        method: "DELETE",
        headers: getAuthHeaders(),
      })

      if (!response.ok) {
        const errorBody = await response.json().catch(() => null)
        const detail = (errorBody?.detail || errorBody?.message) as string | undefined
        throw new Error(detail || "Erreur lors de la suppression du rôle")
      }

      toast({
        title: "Rôle supprimé",
        description: "Le rôle a été supprimé avec succès.",
      })

      setRoles((prev) => prev.filter((r) => r.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (err: any) {
      toast({
        title: "Suppression échouée",
        description: err.message || "Erreur lors de la suppression du rôle",
        variant: "destructive",
      })
    } finally {
      setIsDeleting(false)
    }
  }

  if (!user?.is_admin) {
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
        <div className="mb-6 md:mb-8 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-ajemiua-primary">Gestion des rôles</h1>
            <p className="text-ajemiua-muted-foreground text-sm md:text-base">Créez, modifiez et supprimez les rôles.</p>
          </div>

          <Button onClick={() => setIsCreateOpen(true)} className="inline-flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Ajouter un rôle
          </Button>
        </div>

        {isLoading && (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-ajemiua-primary" />
          </div>
        )}

        {error && !isLoading && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-center">
            <p className="text-amber-800">{error}</p>
          </div>
        )}

        {!isLoading && !error && (
          <div className="bg-white rounded-lg shadow overflow-hidden overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead className="bg-ajemiua-muted border-b border-gray-200">
                <tr>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Rôle</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {roles.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="px-6 py-8 text-center text-gray-500">
                      Aucun rôle trouvé
                    </td>
                  </tr>
                ) : (
                  roles.map((role) => (
                    <tr key={role.id} className="hover:bg-gray-50">
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm font-medium text-gray-900">{role.type}</td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm">
                        <div className="flex items-center gap-2">
                          <Button type="button" variant="outline" size="sm" onClick={() => openEdit(role)}>
                            <Pencil className="w-4 h-4 mr-2" />
                            Modifier
                          </Button>
                          <Button type="button" variant="destructive" size="sm" onClick={() => handleDelete(role)}>
                            <Trash2 className="w-4 h-4 mr-2" />
                            Supprimer
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Créer un rôle</DialogTitle>
            </DialogHeader>

            <div className="space-y-2">
              <Label htmlFor="role_type">Nom du rôle</Label>
              <Input
                id="role_type"
                value={createType}
                onChange={(e) => setCreateType(e.target.value)}
                placeholder="Ex: admin, etudiant..."
                disabled={isSubmitting}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsCreateOpen(false)
                  setCreateType("")
                }}
                disabled={isSubmitting}
              >
                Annuler
              </Button>
              <Button type="button" onClick={handleCreate} disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Création...
                  </>
                ) : (
                  "Créer"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog
          open={isEditOpen}
          onOpenChange={(open) => {
            setIsEditOpen(open)
            if (!open) {
              setEditRole(null)
              setEditType("")
            }
          }}
        >
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Modifier un rôle</DialogTitle>
            </DialogHeader>

            <div className="space-y-2">
              <Label htmlFor="role_type_edit">Nom du rôle</Label>
              <Input
                id="role_type_edit"
                value={editType}
                onChange={(e) => setEditType(e.target.value)}
                placeholder="Ex: admin, etudiant..."
                disabled={isSubmitting}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsEditOpen(false)
                  setEditRole(null)
                  setEditType("")
                }}
                disabled={isSubmitting}
              >
                Annuler
              </Button>
              <Button type="button" onClick={handleEdit} disabled={isSubmitting || !editRole}>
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

        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          title="Supprimer"
          description={deleteTarget ? `Supprimer le rôle "${deleteTarget.type}" ?` : "Supprimer ce rôle ?"}
          cancelText="Annuler"
          confirmText="Supprimer"
          confirmVariant="default"
          confirmClassName="bg-ajemiua-primary hover:bg-ajemiua-accent"
          isLoading={isDeleting}
          onConfirm={confirmDelete}
        />
      </div>
    </DashboardLayout>
  )
}
