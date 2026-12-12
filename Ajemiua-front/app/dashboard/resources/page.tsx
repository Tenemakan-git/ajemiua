"use client"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { useState, useEffect, useCallback, useMemo } from "react"
import { Plus, Edit2, Trash2, Loader2, Search, Eye, ExternalLink } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { useForm } from "react-hook-form"
import { DataService } from "@/lib/api/data"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/contexts/AuthContext"
import { usePermissions } from "@/hooks/use-permissions"
import type { RessourceIslamique } from "@/types"
import { Badge } from "@/components/ui/badge"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"

interface RessourceFormData {
  titre: string
  description?: string
  contenu?: string
  type: "article" | "pdf" | "video" | "audio"
  categorie: "tajwid" | "fiqh" | "aqida" | "hadith" | "coran" | "general"
  statut: "brouillon" | "publie" | "archive"
  url?: string
  is_featured: boolean
  fichiers?: FileList
}

export default function ResourcesPage() {
  const { user } = useAuth()
  const isAdmin = user?.is_admin ?? false
  const permissions = usePermissions()
  const canRead = isAdmin || (!permissions.isLoading && permissions.can("resources:read"))
  const canCreate = isAdmin || (!permissions.isLoading && permissions.can("resources:create"))
  const canUpdate = isAdmin || (!permissions.isLoading && permissions.can("resources:update"))
  const canDelete = isAdmin || (!permissions.isLoading && permissions.can("resources:delete"))

  const [resources, setResources] = useState<RessourceIslamique[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingResource, setEditingResource] = useState<RessourceIslamique | null>(null)
  const [previewResource, setPreviewResource] = useState<RessourceIslamique | null>(null)
  const [resourceDetails, setResourceDetails] = useState<Record<number, RessourceIslamique>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [updatingResourceId, setUpdatingResourceId] = useState<number | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<RessourceIslamique | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState<"all" | RessourceIslamique["type"]>("all")
  const [filterCategory, setFilterCategory] = useState<"all" | NonNullable<RessourceIslamique["categorie"]>>(
    "all",
  )
  const [filterStatus, setFilterStatus] = useState<"all" | NonNullable<RessourceIslamique["statut"]>>(
    "all",
  )
  const [sortBy, setSortBy] = useState<"updated_desc" | "updated_asc" | "title_asc" | "title_desc">(
    "updated_desc",
  )
  const { toast } = useToast()
  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<RessourceFormData>({
    defaultValues: {
      type: "pdf",
      categorie: "general",
      statut: "publie",
      is_featured: false,
    },
  })
  
  const selectedType = watch("type")
  const watchedUrl = watch("url")
  const watchedFiles = watch("fichiers")

  const filteredResources = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    return resources.filter((r) => {
      const matchesSearch =
        !q ||
        (r.titre || "").toLowerCase().includes(q) ||
        (r.description || "").toLowerCase().includes(q) ||
        (r.contenu || "").toLowerCase().includes(q)

      const matchesType = filterType === "all" || r.type === filterType
      const matchesCategory =
        filterCategory === "all" || (r.categorie || "general") === filterCategory
      const matchesStatus =
        filterStatus === "all" || (r.statut || "publie") === filterStatus

      return matchesSearch && matchesType && matchesCategory && matchesStatus
    })
  }, [resources, searchTerm, filterType, filterCategory, filterStatus])

  const ensureResourceDetails = useCallback(
    async (resource: RessourceIslamique) => {
      if (resourceDetails[resource.id]) return resourceDetails[resource.id]
      const hasFilesInfo = Boolean(resource.fichier) || Boolean(resource.files?.length)
      if (hasFilesInfo) return resource

      const detail = await DataService.getRessourceIslamique(resource.id)
      setResourceDetails((prev) => ({ ...prev, [resource.id]: detail }))
      return detail
    },
    [resourceDetails]
  )

  const openPrimaryResource = useCallback(
    async (resource: RessourceIslamique) => {
      const enriched = await ensureResourceDetails(resource)
      const firstFile = enriched.files?.[0]?.fichier || enriched.fichier
      if (firstFile) {
        window.open(DataService.getMediaUrl(firstFile), "_blank")
        return
      }
      if ((enriched.contenu || "").trim()) {
        setPreviewResource(enriched)
        return
      }
      if (enriched.url) {
        window.open(enriched.url, "_blank")
      }
    },
    [ensureResourceDetails]
  )

  const openExternalUrl = (resource: RessourceIslamique) => {
    if (!resource.url) return
    window.open(resource.url, "_blank")
  }

  const startEdit = async (resource: RessourceIslamique) => {
    const enriched = await ensureResourceDetails(resource)
    setEditingResource(enriched)
    reset({
      titre: enriched.titre,
      description: enriched.description || "",
      contenu: enriched.contenu || "",
      type: enriched.type,
      categorie: (enriched.categorie || "general") as any,
      statut: (enriched.statut || "publie") as any,
      url: enriched.url || "",
      is_featured: Boolean(enriched.is_featured),
    })
    setIsDialogOpen(true)
  }

  const patchResource = async (id: number, data: Record<string, string>) => {
    if (!canUpdate) return
    try {
      setUpdatingResourceId(id)
      const fd = new FormData()
      for (const [k, v] of Object.entries(data)) {
        fd.append(k, v)
      }
      const updated = await DataService.updateRessourceIslamique(id, fd)
      setResources((prev) => prev.map((r) => (r.id === id ? updated : r)))
      toast({
        title: "Succès",
        description: "Mise à jour enregistrée",
      })
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : undefined
      toast({
        title: "Erreur",
        description: message || "Erreur lors de la mise à jour",
        variant: "destructive",
      })
    } finally {
      setUpdatingResourceId(null)
    }
  }

  const sortedResources = useMemo(() => {
    const arr = [...filteredResources]
    const getUpdatedTime = (r: RessourceIslamique) => {
      const raw = r.updated_at || r.created_at
      return raw ? new Date(raw).getTime() : 0
    }

    switch (sortBy) {
      case "updated_asc":
        arr.sort((a, b) => getUpdatedTime(a) - getUpdatedTime(b))
        break
      case "updated_desc":
        arr.sort((a, b) => getUpdatedTime(b) - getUpdatedTime(a))
        break
      case "title_desc":
        arr.sort((a, b) => (b.titre || "").localeCompare(a.titre || "", "fr"))
        break
      case "title_asc":
      default:
        arr.sort((a, b) => (a.titre || "").localeCompare(b.titre || "", "fr"))
        break
    }

    return arr
  }, [filteredResources, sortBy])

  const fetchResources = useCallback(async () => {
    try {
      setIsLoading(true)
      const data = await DataService.getRessourcesIslamiques()
      setResources(data)
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : undefined
      toast({
        title: "Erreur",
        description: message || "Erreur lors du chargement des ressources",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }, [toast])

  useEffect(() => {
    if (permissions.isLoading) return
    if (!canRead) {
      setIsLoading(false)
      return
    }
    fetchResources()
  }, [fetchResources, permissions.isLoading, canRead])

  const onSubmit = async (data: RessourceFormData) => {
    if (!editingResource?.id && !canCreate) return
    if (editingResource?.id && !canUpdate) return
    try {
      setIsSubmitting(true)
      const formData = new FormData()
      formData.append("titre", data.titre)
      formData.append("type", data.type)
      formData.append("categorie", data.categorie)
      formData.append("statut", data.statut)
      formData.append("is_featured", String(Boolean(data.is_featured)))

      if (data.description) {
        formData.append("description", data.description)
      }
      if (data.contenu) {
        formData.append("contenu", data.contenu)
      }
      if (data.url) {
        formData.append("url", data.url)
      }

      const files = data.fichiers
      if (files && files.length) {
        for (const f of Array.from(files)) {
          formData.append("fichiers", f)
        }
      }

      if (editingResource?.id) {
        await DataService.updateRessourceIslamique(editingResource.id, formData)
        toast({
          title: "Succès",
          description: "Ressource modifiée avec succès",
        })
      } else {
        await DataService.createRessourceIslamique(formData)
        toast({
          title: "Succès",
          description: "Ressource créée avec succès",
        })
      }
      setIsDialogOpen(false)
      setEditingResource(null)
      reset()
      fetchResources()
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : undefined
      toast({
        title: "Erreur",
        description: message || "Erreur lors de l'enregistrement de la ressource",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const openCreateDialog = () => {
    if (!canCreate) return
    setEditingResource(null)
    reset({
      titre: "",
      description: "",
      contenu: "",
      type: "pdf",
      categorie: "general",
      statut: "publie",
      url: "",
      is_featured: false,
      fichiers: undefined,
    })
    setIsDialogOpen(true)
  }

  const openEditDialog = async (resource: RessourceIslamique) => {
    if (!canUpdate) return
    await startEdit(resource)
  }

  const handleDelete = async (resource: RessourceIslamique) => {
    if (!resource?.id) return
    if (!canDelete) return
    setDeleteTarget(resource)
  }

  const confirmDelete = async () => {
    if (!deleteTarget?.id) return
    try {
      setIsDeleting(true)
      await DataService.deleteRessourceIslamique(deleteTarget.id)
      toast({
        title: "Succès",
        description: "Ressource supprimée",
      })
      setDeleteTarget(null)
      fetchResources()
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : undefined
      toast({
        title: "Erreur",
        description: message || "Erreur lors de la suppression",
        variant: "destructive",
      })
    } finally {
      setIsDeleting(false)
    }
  }

  if (permissions.isLoading) {
    return (
      <DashboardLayout>
        <div className="p-4 md:p-6 lg:p-8">
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-gray-700">Chargement des permissions...</div>
        </div>
      </DashboardLayout>
    )
  }

  if (!canRead) {
    return (
      <DashboardLayout>
        <div className="p-4 md:p-6 lg:p-8">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900">Accès refusé.</div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="p-4 md:p-6 lg:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 md:mb-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-ajemiua-primary">Ressources Islamiques</h1>
            <p className="text-ajemiua-muted-foreground text-sm md:text-base">
              {isAdmin ? "Gérez les ressources islamiques" : "Consultez les ressources islamiques"}
            </p>
          </div>
          {canCreate && (
            <Button
              onClick={openCreateDialog}
              className="bg-ajemiua-primary text-ajemiua-primary-foreground hover:bg-ajemiua-accent"
            >
              <Plus className="w-5 h-5" />
              <span className="hidden sm:inline">Ajouter une ressource</span>
              <span className="sm:hidden">Ajouter</span>
            </Button>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-4 md:p-5 mb-6">
          <div className="flex flex-col lg:flex-row gap-3 lg:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Rechercher (titre, description, contenu)..."
                className="pl-9"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 lg:w-[720px]">
              <Select value={filterType} onValueChange={(v) => setFilterType(v as typeof filterType)}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous types</SelectItem>
                  <SelectItem value="article">article</SelectItem>
                  <SelectItem value="pdf">pdf</SelectItem>
                  <SelectItem value="audio">audio</SelectItem>
                  <SelectItem value="video">video</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={filterCategory}
                onValueChange={(v) => setFilterCategory(v as typeof filterCategory)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Catégorie" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes catégories</SelectItem>
                  <SelectItem value="general">general</SelectItem>
                  <SelectItem value="tajwid">tajwid</SelectItem>
                  <SelectItem value="fiqh">fiqh</SelectItem>
                  <SelectItem value="aqida">aqida</SelectItem>
                  <SelectItem value="hadith">hadith</SelectItem>
                  <SelectItem value="coran">coran</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={filterStatus}
                onValueChange={(v) => setFilterStatus(v as typeof filterStatus)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous statuts</SelectItem>
                  <SelectItem value="publie">publie</SelectItem>
                  <SelectItem value="brouillon">brouillon</SelectItem>
                  <SelectItem value="archive">archive</SelectItem>
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Tri" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="updated_desc">Dernière mise à jour (récent)</SelectItem>
                  <SelectItem value="updated_asc">Dernière mise à jour (ancien)</SelectItem>
                  <SelectItem value="title_asc">Titre (A-Z)</SelectItem>
                  <SelectItem value="title_desc">Titre (Z-A)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-3 text-xs md:text-sm text-gray-500">
            {filteredResources.length} résultat(s) / {resources.length}
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-ajemiua-primary" />
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="bg-ajemiua-muted border-b border-gray-200">
                <tr>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Titre</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Type</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Catégorie</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Statut</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">En vedette</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Maj</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Fichiers</th>
                  {(canUpdate || canDelete) && (
                    <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredResources.length === 0 ? (
                  <tr>
                    <td colSpan={(canUpdate || canDelete) ? 8 : 7} className="px-4 md:px-6 py-8 text-center text-gray-500">
                      Aucune ressource trouvée
                    </td>
                  </tr>
                ) : (
                  sortedResources.map((resource) => (
                    <tr key={resource.id} className="hover:bg-gray-50">
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm font-medium text-gray-900">
                        <div className="flex flex-col">
                          <span className="line-clamp-1">{resource.titre}</span>
                          {resource.url && (
                            <button
                              type="button"
                              onClick={() => openExternalUrl(resource)}
                              className="text-xs text-blue-600 hover:underline text-left inline-flex items-center gap-1 mt-1"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              Lien externe
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">
                        <Badge variant="secondary" className="capitalize">{resource.type}</Badge>
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">
                        <Badge variant="outline" className="capitalize">{resource.categorie || "general"}</Badge>
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">
                        {canUpdate ? (
                          <Select
                            value={(resource.statut || "publie") as NonNullable<RessourceIslamique["statut"]>}
                            onValueChange={(v) => patchResource(resource.id, { statut: v })}
                            disabled={updatingResourceId === resource.id}
                          >
                            <SelectTrigger className="h-8 w-36">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="publie">publie</SelectItem>
                              <SelectItem value="brouillon">brouillon</SelectItem>
                              <SelectItem value="archive">archive</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <Badge variant="outline" className="capitalize">{resource.statut || "publie"}</Badge>
                        )}
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">
                        <Switch
                          checked={Boolean(resource.is_featured)}
                          disabled={!canUpdate || updatingResourceId === resource.id}
                          onCheckedChange={(checked) =>
                            patchResource(resource.id, { is_featured: String(Boolean(checked)) })
                          }
                        />
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600 whitespace-nowrap">
                        {resource.updated_at || resource.created_at
                          ? new Date(resource.updated_at || resource.created_at || "").toLocaleDateString("fr-FR")
                          : "-"}
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">
                        {String(resource.files_count ?? 0)}
                      </td>
                      {(canUpdate || canDelete) && (
                        <td className="px-4 md:px-6 py-4 text-xs md:text-sm">
                          <div className="flex items-center gap-2">
                            <button
                              className="p-1 hover:bg-emerald-100 rounded text-emerald-700"
                              onClick={() => void openPrimaryResource(resource)}
                              type="button"
                              title="Aperçu"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              className="p-1 hover:bg-blue-100 rounded text-blue-600"
                              onClick={() => void openEditDialog(resource)}
                              type="button"
                              title="Modifier"
                              disabled={!canUpdate}
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              className="p-1 hover:bg-red-100 rounded text-red-600"
                              onClick={() => handleDelete(resource)}
                              type="button"
                              title="Supprimer"
                              disabled={!canDelete}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        <Dialog open={Boolean(previewResource)} onOpenChange={() => setPreviewResource(null)}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{previewResource?.titre}</DialogTitle>
            </DialogHeader>
            <div className="prose max-w-none whitespace-pre-wrap">
              {previewResource?.contenu}
            </div>
          </DialogContent>
        </Dialog>

        {(canCreate || canUpdate) && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingResource ? "Modifier une ressource" : "Ajouter une ressource islamique"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {Object.keys(errors).length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  Veuillez corriger les champs en rouge.
                </div>
              )}
              <input type="hidden" {...register("type", { required: true })} />
              <input type="hidden" {...register("categorie", { required: true })} />
              <input type="hidden" {...register("statut", { required: true })} />
              <div className="space-y-2">
                <Label htmlFor="titre">Titre *</Label>
                <Input
                  id="titre"
                  {...register("titre", { required: "Le titre est requis" })}
                  placeholder="Titre de la ressource"
                />
                {errors.titre && <p className="text-sm text-amber-700">{errors.titre.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  {...register("description")}
                  placeholder="Résumé (optionnel)"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contenu">Contenu</Label>
                <Textarea
                  id="contenu"
                  {...register("contenu")}
                  placeholder="Contenu de la ressource"
                  rows={6}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Type *</Label>
                <Select
                  value={selectedType}
                  onValueChange={(v) => setValue("type", v as RessourceFormData["type"], { shouldValidate: true })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="article">article</SelectItem>
                    <SelectItem value="pdf">pdf</SelectItem>
                    <SelectItem value="audio">audio</SelectItem>
                    <SelectItem value="video">video</SelectItem>
                  </SelectContent>
                </Select>
                {errors.type && <p className="text-sm text-amber-700">{errors.type.message}</p>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="categorie">Catégorie *</Label>
                  <Select
                    value={watch("categorie")}
                    onValueChange={(v) => setValue("categorie", v as RessourceFormData["categorie"], { shouldValidate: true })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Catégorie" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">general</SelectItem>
                      <SelectItem value="tajwid">tajwid</SelectItem>
                      <SelectItem value="fiqh">fiqh</SelectItem>
                      <SelectItem value="aqida">aqida</SelectItem>
                      <SelectItem value="hadith">hadith</SelectItem>
                      <SelectItem value="coran">coran</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.categorie && <p className="text-sm text-amber-700">{errors.categorie.message as any}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="statut">Statut *</Label>
                  <Select
                    value={watch("statut")}
                    onValueChange={(v) => setValue("statut", v as RessourceFormData["statut"], { shouldValidate: true })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Statut" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="publie">publie</SelectItem>
                      <SelectItem value="brouillon">brouillon</SelectItem>
                      <SelectItem value="archive">archive</SelectItem>
                    </SelectContent>
                  </Select>
                  {errors.statut && <p className="text-sm text-amber-700">{errors.statut.message as any}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="url">Lien externe (ou fichier) *</Label>
                <Input
                  id="url"
                  type="url"
                  {...register("url", {
                    validate: (v) => {
                      const hasUrl = Boolean((v || "").trim())
                      const hasFiles = Boolean(watchedFiles && watchedFiles.length)
                      if (hasUrl || hasFiles) return true
                      return "Veuillez fournir un lien ou au moins un fichier"
                    },
                  })}
                  placeholder="https://..."
                />
                {errors.url && <p className="text-sm text-amber-700">{errors.url.message as any}</p>}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="fichiers">Fichiers (ou lien) *</Label>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="is_featured">En vedette</Label>
                    <Switch
                      checked={Boolean(watch("is_featured"))}
                      onCheckedChange={(checked) => setValue("is_featured", checked)}
                    />
                  </div>
                </div>
                <Input
                  id="fichiers"
                  type="file"
                  multiple
                  accept=".pdf,.mp3,.mp4"
                  {...register("fichiers", {
                    validate: (v) => {
                      const hasFiles = Boolean(v && v.length)
                      const hasUrl = Boolean((watchedUrl || "").trim())
                      if (hasFiles || hasUrl) return true
                      return "Veuillez fournir au moins un fichier ou un lien"
                    },
                  })}
                />
                {errors.fichiers && <p className="text-sm text-amber-700">{errors.fichiers.message as any}</p>}
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsDialogOpen(false)
                    setEditingResource(null)
                    reset()
                  }}
                >
                  Annuler
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      En cours...
                    </>
                  ) : (
                    editingResource ? "Enregistrer" : "Créer"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        )}

        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          title="Supprimer"
          description="Supprimer cette ressource ?"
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
