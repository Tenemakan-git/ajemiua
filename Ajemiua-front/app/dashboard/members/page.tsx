"use client"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { useEffect, useRef, useState } from "react"
import { Search, Loader2, ChevronDown, Pencil } from "lucide-react"
import { AdminService } from "@/lib/api/admin"
import { API_ENDPOINTS, getApiUrl, getAuthHeaders } from "@/configs/config"
import { authFetch } from "@/lib/api/auth-fetch"
import { useAuth } from "@/contexts/AuthContext"
import { useToast } from "@/hooks/use-toast"
import { usePermissions } from "@/hooks/use-permissions"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import type { User } from "@/types"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"

export default function MembersPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const permissions = usePermissions()
  const [users, setUsers] = useState<User[]>([])
  const [roles, setRoles] = useState<Array<{ id: number; type: string }>>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [isAddUserMenuOpen, setIsAddUserMenuOpen] = useState(false)
  const addUserMenuRef = useRef<HTMLDivElement | null>(null)
  const [isManualAddDialogOpen, setIsManualAddDialogOpen] = useState(false)
  const [isExcelImportDialogOpen, setIsExcelImportDialogOpen] = useState(false)
  const [excelFile, setExcelFile] = useState<File | null>(null)
  const [isImportingExcel, setIsImportingExcel] = useState(false)
  const [isCreatingUser, setIsCreatingUser] = useState(false)
  const [manualFormErrors, setManualFormErrors] = useState<Record<string, string>>({})
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editUser, setEditUser] = useState<User | null>(null)
  const [isUpdatingUser, setIsUpdatingUser] = useState(false)
  const [editFormErrors, setEditFormErrors] = useState<Record<string, string>>({})
  const [manualUserForm, setManualUserForm] = useState({
    nom: "",
    prenom: "",
    telephone: "",
    filiere: "",
    genre: "",
  })

  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const [editUserForm, setEditUserForm] = useState({
    matricule: "",
    nom: "",
    prenom: "",
    telephone: "",
    filiere: "",
    genre: "",
    roleId: "",
  })

  const validateManualForm = () => {
    const next: Record<string, string> = {}
    if (!manualUserForm.nom.trim()) next.nom = "Le nom est requis"
    if (!manualUserForm.prenom.trim()) next.prenom = "Le prénom est requis"
    if (!manualUserForm.telephone.trim()) next.telephone = "Le téléphone est requis"
    if (!manualUserForm.filiere.trim()) next.filiere = "La filière est requise"
    if (!manualUserForm.genre.trim()) next.genre = "Le genre est requis"
    setManualFormErrors(next)
    return Object.keys(next).length === 0
  }

  const validateEditForm = () => {
    const next: Record<string, string> = {}
    if (!editUserForm.nom.trim()) next.nom = "Le nom est requis"
    if (!editUserForm.prenom.trim()) next.prenom = "Le prénom est requis"
    if (!editUserForm.telephone.trim()) next.telephone = "Le téléphone est requis"
    if (!editUserForm.filiere.trim()) next.filiere = "La filière est requise"
    if (!editUserForm.genre.trim()) next.genre = "Le genre est requis"
    if (editUserForm.matricule !== "ADMIN001" && !editUserForm.roleId.trim()) {
      next.roleId = "Le rôle est requis"
    }
    setEditFormErrors(next)
    return Object.keys(next).length === 0
  }

  const fetchUsers = async () => {
    try {
      setIsLoading(true)
      setError(null)
      const data = await AdminService.getAllUsers()
      setUsers(data)
    } catch (err: any) {
      setError(err.message || "Erreur lors du chargement des utilisateurs")
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateUser = async () => {
    if (!editUser) return

    try {
      setIsUpdatingUser(true)

      const payload: Parameters<typeof AdminService.updateUser>[1] = {
        nom: editUserForm.nom.trim(),
        prenom: editUserForm.prenom.trim(),
        telephone: editUserForm.telephone.trim(),
        filiere: editUserForm.filiere.trim(),
        genre: editUserForm.genre.trim(),
      }

      if (editUser.matricule !== "ADMIN001") {
        const roleId = editUserForm.roleId ? Number(editUserForm.roleId) : null
        if (roleId && Number.isFinite(roleId)) {
          payload.roles_ids = [roleId]
        } else {
          payload.roles_ids = []
        }
      }

      const updated = await AdminService.updateUser(editUser.id, payload)
      setUsers((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))

      toast({
        title: "Utilisateur modifié",
        description: "Les informations ont été mises à jour avec succès.",
      })

      setIsEditDialogOpen(false)
      setEditUser(null)
    } catch (err: any) {
      toast({
        title: "Modification échouée",
        description: err.message || "Erreur lors de la modification",
        variant: "destructive",
      })
    } finally {
      setIsUpdatingUser(false)
    }
  }

  const fetchRoles = async () => {
    try {
      const response = await authFetch(getApiUrl(API_ENDPOINTS.ROLES), {
        method: "GET",
        headers: getAuthHeaders(),
      })

      if (!response.ok) {
        throw new Error("Erreur lors du chargement des rôles")
      }

      const data = (await response.json()) as Array<{ id: number; type: string }>
      setRoles(data)
    } catch (err: any) {
      console.error(err)
    }
  }

  useEffect(() => {
    if (!user) return
    if (permissions.isLoading) return

    if (permissions.can("members:read")) {
      fetchUsers()
      fetchRoles()
      return
    }

    setError("Vous n'avez pas les permissions pour accéder à cette page")
    setIsLoading(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, permissions.isLoading])

  const getPrimaryRoleId = (u: User): number | null => {
    const userRoles = u.roles || []
    if (userRoles.length === 0) return null
    const first = userRoles[0]
    if (typeof first === "number") return first
    return first.id
  }

  const getRoleLabels = (u: User): string[] => {
    const userRoles = u.roles || []
    if (userRoles.length === 0) return []

    const labels = userRoles
      .map((r) => {
        if (typeof r === "number") {
          return roles.find((x) => x.id === r)?.type || ""
        }
        return (r as any)?.type || ""
      })
      .map((x) => (x || "").trim())
      .filter(Boolean)

    return Array.from(new Set(labels))
  }

  const openEdit = (u: User) => {
    setEditUser(u)
    const roleId = getPrimaryRoleId(u)
    setEditUserForm({
      matricule: u.matricule,
      nom: u.nom,
      prenom: u.prenom,
      telephone: u.telephone,
      filiere: u.filiere || "",
      genre: u.genre || "",
      roleId: roleId ? String(roleId) : "",
    })
    setEditFormErrors({})
    setIsEditDialogOpen(true)
  }

  useEffect(() => {
    if (!isAddUserMenuOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      const targetNode = event.target as Node | null
      if (!targetNode) return

      if (addUserMenuRef.current && !addUserMenuRef.current.contains(targetNode)) {
        setIsAddUserMenuOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsAddUserMenuOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isAddUserMenuOpen])

  const filteredUsers = users.filter(
    (user) => {
      const q = searchTerm.trim().toLowerCase()
      if (!q) return true

      const name = `${user.prenom} ${user.nom}`.toLowerCase()
      const matricule = (user.matricule || "").toLowerCase()
      const phone = user.telephone || ""
      const roleLabels = getRoleLabels(user).join(" ").toLowerCase()

      return (
        name.includes(q) ||
        matricule.includes(q) ||
        phone.includes(searchTerm.trim()) ||
        roleLabels.includes(q)
      )
    }
  )

  const roleStats = filteredUsers.reduce<Record<string, number>>((acc, u) => {
    const labels = getRoleLabels(u)
    if (labels.length === 0) {
      acc["Sans rôle"] = (acc["Sans rôle"] || 0) + 1
      return acc
    }
    for (const label of labels) {
      acc[label] = (acc[label] || 0) + 1
    }
    return acc
  }, {})

  const roleStatsEntries = Object.entries(roleStats).sort((a, b) => b[1] - a[1])

  const handleDelete = async (userId: number) => {
    try {
      setIsDeleting(true)
      await AdminService.deleteUser(userId)
      setUsers((prev) => prev.filter((u) => u.id !== userId))
      toast({
        title: "Utilisateur supprimé",
        description: "L'utilisateur a été supprimé avec succès.",
      })
    } catch (err: any) {
      toast({
        title: "Erreur",
        description: err.message || "Erreur lors de la suppression",
        variant: "destructive",
      })
    } finally {
      setIsDeleting(false)
      setDeleteTargetId(null)
    }
  }

  const handleManualAdd = () => {
    setIsAddUserMenuOpen(false)
    setIsManualAddDialogOpen(true)
  }

  const handleExcelImport = () => {
    setIsAddUserMenuOpen(false)
    setExcelFile(null)
    setIsExcelImportDialogOpen(true)
  }

  const downloadImportPdf = (created: { user: User; credentials: { matricule: string; password: string } }[]) => {
    if (!created || created.length === 0) return

    const loginUrl = `${window.location.origin}/authentification/login`
    const now = new Date()
    const dateLabel = now.toISOString().slice(0, 10)

    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" })
    doc.setFontSize(16)
    doc.text("Accès par défaut - Import des membres", 40, 48)

    doc.setFontSize(10)
    doc.text(`Date: ${now.toLocaleString("fr-FR")}`, 40, 68)
    doc.text(`Lien de connexion: ${loginUrl}`, 40, 84)

    const rows = created.map((c) => {
      const u = c.user
      return [
        u.nom || "",
        u.prenom || "",
        u.telephone || "",
        u.filiere || "",
        c.credentials?.matricule || u.matricule || "",
        c.credentials?.password || "",
      ]
    })

    autoTable(doc, {
      startY: 110,
      head: [["Nom", "Prénom", "Téléphone", "Filière", "Matricule", "Mot de passe"]],
      body: rows,
      styles: { fontSize: 9, cellPadding: 6, overflow: "linebreak" },
      headStyles: { fillColor: [16, 83, 63] },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      margin: { left: 40, right: 40 },
    })

    doc.save(`acces-membres-import-${dateLabel}.pdf`)
  }

  if (permissions.isLoading) {
    return (
      <DashboardLayout>
        <div className="p-4 md:p-6 lg:p-8">
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-ajemiua-primary" />
          </div>
        </div>
      </DashboardLayout>
    )
  }

  if (!permissions.can("members:read")) {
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
            <h1 className="text-2xl md:text-3xl font-bold text-ajemiua-primary">Gestion des Membres</h1>
            <p className="text-ajemiua-muted-foreground text-sm md:text-base">Gérez les membres et approuvez les inscriptions</p>
          </div>

          {permissions.can("members:create") && (
            <div className="relative" ref={addUserMenuRef}>
              <button
                type="button"
                onClick={() => setIsAddUserMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-ajemiua-primary text-white hover:opacity-90 transition-opacity"
                aria-haspopup="menu"
                aria-expanded={isAddUserMenuOpen}
              >
                Ajouter un utilisateur
                <ChevronDown className="w-4 h-4" />
              </button>

              {isAddUserMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden z-20"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleManualAdd}
                    className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    Ajout manuel
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleExcelImport}
                    className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    Importation via un fichier Excel/CSV
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <Dialog open={isManualAddDialogOpen} onOpenChange={setIsManualAddDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Inscription</DialogTitle>
            </DialogHeader>
            <form
              onSubmit={async (e) => {
                e.preventDefault()

                if (!validateManualForm()) {
                  return
                }

                try {
                  setIsCreatingUser(true)

                  const payload: Parameters<typeof AdminService.createUser>[0] = {
                    nom: manualUserForm.nom,
                    prenom: manualUserForm.prenom,
                    telephone: manualUserForm.telephone,
                    filiere: manualUserForm.filiere,
                    genre: manualUserForm.genre,
                  }

                  const result = await AdminService.createUser(payload)

                  toast({
                    title: "Utilisateur créé",
                    description: `Matricule: ${result.credentials.matricule} | Mot de passe: ${result.credentials.password}`,
                  })

                  setIsManualAddDialogOpen(false)
                  setManualUserForm({ nom: "", prenom: "", telephone: "", filiere: "", genre: "" })
                  setManualFormErrors({})
                  await fetchUsers()
                } catch (err: any) {
                  toast({
                    title: "Inscription échouée",
                    description: err.message || "Erreur lors de la création de l'utilisateur",
                    className: "border border-amber-200 bg-amber-50 text-amber-950",
                  })
                } finally {
                  setIsCreatingUser(false)
                }
              }}
              className="space-y-4"
            >
              {Object.keys(manualFormErrors).length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  Veuillez corriger les champs en rouge.
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nom">Nom *</Label>
                  <Input
                    id="nom"
                    value={manualUserForm.nom}
                    onChange={(e) => setManualUserForm((p) => ({ ...p, nom: e.target.value }))}
                    placeholder="Nom"
                  />
                  {manualFormErrors.nom && <p className="text-sm text-amber-700">{manualFormErrors.nom}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="prenom">Prénom *</Label>
                  <Input
                    id="prenom"
                    value={manualUserForm.prenom}
                    onChange={(e) => setManualUserForm((p) => ({ ...p, prenom: e.target.value }))}
                    placeholder="Prénom"
                  />
                  {manualFormErrors.prenom && <p className="text-sm text-amber-700">{manualFormErrors.prenom}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="telephone">Téléphone *</Label>
                  <Input
                    id="telephone"
                    value={manualUserForm.telephone}
                    onChange={(e) => setManualUserForm((p) => ({ ...p, telephone: e.target.value }))}
                    placeholder="Téléphone"
                  />
                  {manualFormErrors.telephone && <p className="text-sm text-amber-700">{manualFormErrors.telephone}</p>}
                </div>

                <div className="space-y-2">
                  <Label>Genre *</Label>
                  <div className="flex items-center gap-6 pt-1">
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="radio"
                        name="genre"
                        value="M"
                        checked={manualUserForm.genre === "M"}
                        onChange={() => setManualUserForm((p) => ({ ...p, genre: "M" }))}
                        className="h-4 w-4"
                      />
                      M
                    </label>
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="radio"
                        name="genre"
                        value="F"
                        checked={manualUserForm.genre === "F"}
                        onChange={() => setManualUserForm((p) => ({ ...p, genre: "F" }))}
                        className="h-4 w-4"
                      />
                      F
                    </label>
                  </div>
                  {manualFormErrors.genre && <p className="text-sm text-amber-700">{manualFormErrors.genre}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="filiere">Filière *</Label>
                <Input
                  id="filiere"
                  value={manualUserForm.filiere}
                  onChange={(e) => setManualUserForm((p) => ({ ...p, filiere: e.target.value }))}
                  placeholder="Filière"
                />
                {manualFormErrors.filiere && <p className="text-sm text-amber-700">{manualFormErrors.filiere}</p>}
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsManualAddDialogOpen(false)
                    setManualUserForm({ nom: "", prenom: "", telephone: "", filiere: "", genre: "" })
                    setManualFormErrors({})
                  }}
                  disabled={isCreatingUser}
                >
                  Annuler
                </Button>
                <Button type="submit" disabled={isCreatingUser}>
                  {isCreatingUser ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Enregistrement...
                    </>
                  ) : (
                    "Enregistrer"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog
          open={isEditDialogOpen}
          onOpenChange={(open) => {
            setIsEditDialogOpen(open)
            if (!open) {
              setEditUser(null)
              setEditFormErrors({})
            }
          }}
        >
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Modifier un membre</DialogTitle>
            </DialogHeader>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!validateEditForm()) return
                void handleUpdateUser()
              }}
              className="space-y-4"
            >
              {Object.keys(editFormErrors).length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  Veuillez corriger les champs en rouge.
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit_matricule">Matricule</Label>
                  <Input id="edit_matricule" value={editUserForm.matricule} disabled />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit_role">Rôle *</Label>
                  <select
                    id="edit_role"
                    value={editUserForm.roleId}
                    onChange={(e) => setEditUserForm((p) => ({ ...p, roleId: e.target.value }))}
                    className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                    disabled={isUpdatingUser || editUserForm.matricule === "ADMIN001"}
                  >
                    <option value="">Aucun</option>
                    {roles.map((r) => (
                      <option key={r.id} value={String(r.id)}>
                        {r.type}
                      </option>
                    ))}
                  </select>
                  {editFormErrors.roleId && <p className="text-sm text-amber-700">{editFormErrors.roleId}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit_nom">Nom *</Label>
                  <Input
                    id="edit_nom"
                    value={editUserForm.nom}
                    onChange={(e) => setEditUserForm((p) => ({ ...p, nom: e.target.value }))}
                    placeholder="Nom"
                    disabled={isUpdatingUser}
                  />
                  {editFormErrors.nom && <p className="text-sm text-amber-700">{editFormErrors.nom}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit_prenom">Prénom *</Label>
                  <Input
                    id="edit_prenom"
                    value={editUserForm.prenom}
                    onChange={(e) => setEditUserForm((p) => ({ ...p, prenom: e.target.value }))}
                    placeholder="Prénom"
                    disabled={isUpdatingUser}
                  />
                  {editFormErrors.prenom && <p className="text-sm text-amber-700">{editFormErrors.prenom}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit_telephone">Téléphone *</Label>
                  <Input
                    id="edit_telephone"
                    value={editUserForm.telephone}
                    onChange={(e) => setEditUserForm((p) => ({ ...p, telephone: e.target.value }))}
                    placeholder="Téléphone"
                    disabled={isUpdatingUser}
                  />
                  {editFormErrors.telephone && <p className="text-sm text-amber-700">{editFormErrors.telephone}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Genre *</Label>
                  <div className="flex items-center gap-6 pt-1">
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="radio"
                        name="edit_genre"
                        value="M"
                        checked={editUserForm.genre === "M"}
                        onChange={() => setEditUserForm((p) => ({ ...p, genre: "M" }))}
                        className="h-4 w-4"
                        disabled={isUpdatingUser}
                      />
                      M
                    </label>
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="radio"
                        name="edit_genre"
                        value="F"
                        checked={editUserForm.genre === "F"}
                        onChange={() => setEditUserForm((p) => ({ ...p, genre: "F" }))}
                        className="h-4 w-4"
                        disabled={isUpdatingUser}
                      />
                      F
                    </label>
                  </div>
                  {editFormErrors.genre && <p className="text-sm text-amber-700">{editFormErrors.genre}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit_filiere">Filière *</Label>
                <Input
                  id="edit_filiere"
                  value={editUserForm.filiere}
                  onChange={(e) => setEditUserForm((p) => ({ ...p, filiere: e.target.value }))}
                  placeholder="Filière"
                  disabled={isUpdatingUser}
                />
                {editFormErrors.filiere && <p className="text-sm text-amber-700">{editFormErrors.filiere}</p>}
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditDialogOpen(false)
                    setEditUser(null)
                  }}
                  disabled={isUpdatingUser}
                >
                  Annuler
                </Button>
                <Button type="submit" disabled={isUpdatingUser}>
                  {isUpdatingUser ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Enregistrement...
                    </>
                  ) : (
                    "Enregistrer"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={isExcelImportDialogOpen} onOpenChange={setIsExcelImportDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Importation via un fichier Excel/CSV</DialogTitle>
            </DialogHeader>

            <form
              onSubmit={async (e) => {
                e.preventDefault()

                if (!excelFile) {
                  toast({
                    title: "Fichier requis",
                    description: "Veuillez sélectionner un fichier Excel (.xls/.xlsx) ou CSV (.csv).",
                    className: "border border-amber-200 bg-amber-50 text-amber-950",
                  })
                  return
                }

                try {
                  setIsImportingExcel(true)

                  const result = await AdminService.importUsers(excelFile)

                  toast({
                    title: "Import terminé",
                    description: `${result.created_count} utilisateur(s) créé(s)${result.error_count ? ` | ${result.error_count} erreur(s)` : ''}`,
                  })

                  if (result.error_count) {
                    const firstErrors = result.errors
                      .slice(0, 3)
                      .map((e) => `Ligne ${e.row}: ${e.detail}`)
                      .join(' | ')

                    toast({
                      title: "Certaines lignes n'ont pas été importées",
                      description: firstErrors || "Des erreurs ont été détectées.",
                      className: "border border-amber-200 bg-amber-50 text-amber-950",
                    })
                  }

                  try {
                    if (result.created?.length) {
                      downloadImportPdf(result.created)
                    }
                  } catch (pdfErr: any) {
                    toast({
                      title: "PDF non généré",
                      description: pdfErr?.message || "Impossible de générer le PDF après l'import.",
                      className: "border border-amber-200 bg-amber-50 text-amber-950",
                    })
                  }

                  setIsExcelImportDialogOpen(false)
                  setExcelFile(null)
                  await fetchUsers()
                } catch (err: any) {
                  toast({
                    title: "Importation échouée",
                    description: err.message || "Erreur lors de l'importation",
                    className: "border border-amber-200 bg-amber-50 text-amber-950",
                  })
                } finally {
                  setIsImportingExcel(false)
                }
              }}
              className="space-y-4"
            >
          <div className="space-y-2">
            <Label htmlFor="excel_file">Fichier Excel</Label>
            <Input
              id="excel_file"
              type="file"
              accept=".xls,.xlsx,.csv,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={(e) => {
                const file = e.target.files?.[0] || null
                setExcelFile(file)
              }}
              disabled={isImportingExcel}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsExcelImportDialogOpen(false)
                setExcelFile(null)
              }}
              disabled={isImportingExcel}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={isImportingExcel}>
              {isImportingExcel ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Importation...
                </>
              ) : (
                "Importer"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

        {/* Search */}
        <div className="mb-6 relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-ajemiua-muted-foreground" />
          <input
            type="text"
            placeholder="Rechercher par nom, matricule, téléphone ou rôle..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-ajemiua-primary"
          />
        </div>

        {!isLoading && !error && (
          <div className="mb-6 flex flex-wrap gap-2">
            <Badge variant="secondary">Total: {filteredUsers.length}</Badge>
            {roleStatsEntries.map(([label, count]) => (
              <Badge key={label} variant="outline" className="capitalize">
                {label}: {count}
              </Badge>
            ))}
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-ajemiua-primary" />
          </div>
        )}

        {/* Error */}
        {error && !isLoading && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-center">
            <p className="text-amber-800">{error}</p>
          </div>
        )}

        {/* Users Table */}
        {!isLoading && !error && (
          <div className="bg-white rounded-lg shadow overflow-hidden overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="bg-ajemiua-muted border-b border-gray-200">
                <tr>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Matricule</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Nom</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Rôles</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Filière</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Genre</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Téléphone</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Date d'inscription</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-8 text-center text-gray-500">
                      Aucun utilisateur trouvé
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((userItem) => (
                    <tr key={userItem.id} className="hover:bg-gray-50">
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm font-medium text-gray-900">{userItem.matricule}</td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-900">
                        {userItem.prenom} {userItem.nom}
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">
                        {(() => {
                          const labels = getRoleLabels(userItem)
                          if (labels.length === 0) return "-"
                          return (
                            <div className="flex flex-wrap gap-1">
                              {labels.map((label) => (
                                <Badge key={label} variant="outline" className="capitalize">
                                  {label}
                                </Badge>
                              ))}
                            </div>
                          )
                        })()}
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">{userItem.filiere || "-"}</td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">{userItem.genre || "-"}</td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">{userItem.telephone}</td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">
                        {new Date(userItem.date_joined).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm">
                        <div className="flex items-center gap-2">
                          {permissions.can("members:update") && (
                            <Button type="button" variant="outline" size="sm" onClick={() => openEdit(userItem)}>
                              <Pencil className="w-4 h-4 mr-2" />
                              Modifier
                            </Button>
                          )}
                          {permissions.can("members:delete") && (
                            <button
                              onClick={() => setDeleteTargetId(userItem.id)}
                              className="px-3 py-1.5 rounded-md bg-red-600 text-white hover:bg-red-700 transition-colors"
                            >
                              Supprimer
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        <ConfirmDialog
          open={deleteTargetId !== null}
          onOpenChange={(open) => {
            if (!open) setDeleteTargetId(null)
          }}
          title="Supprimer"
          description="Voulez-vous vraiment supprimer cet utilisateur ?"
          cancelText="Annuler"
          confirmText="Supprimer"
          confirmVariant="default"
          confirmClassName="bg-ajemiua-primary hover:bg-ajemiua-accent"
          isLoading={isDeleting}
          onConfirm={() => {
            if (deleteTargetId === null) return
            return handleDelete(deleteTargetId)
          }}
        />
      </div>
    </DashboardLayout>
  )
}
