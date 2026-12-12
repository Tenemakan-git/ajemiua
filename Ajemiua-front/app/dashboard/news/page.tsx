"use client"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { useState, useEffect, useMemo } from "react"
import { Plus, Edit2, Trash2, Loader2, Eye } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { useForm, Controller } from "react-hook-form"
import { DataService } from "@/lib/api/data"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/contexts/AuthContext"
import { usePermissions } from "@/hooks/use-permissions"
import type { Actualite } from "@/types"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"

interface News {
  id: string
  title: string
  category: string
  date: string
  featured: boolean
}

interface ActualiteFormData {
  titre: string
  contenu: string
  date: string
  porter: "Local" | "National" | "International"
  duree: "jamais" | "24h" | "7 jours" | "14 jours"
  media: FileList
  type_resource?: "lien" | "pdf" | "none"
  lien_resource?: string
  nombre_pdfs?: number
  fichiers_resource?: FileList
}

export default function NewsPage() {
  const { user } = useAuth()
  const isAdmin = user?.is_admin ?? false
  const permissions = usePermissions()
  const canRead = isAdmin || (!permissions.isLoading && permissions.can("news:read"))
  const canCreate = isAdmin || (!permissions.isLoading && permissions.can("news:create"))
  const canUpdate = isAdmin || (!permissions.isLoading && permissions.can("news:update"))
  const canDelete = isAdmin || (!permissions.isLoading && permissions.can("news:delete"))

  const [news, setNews] = useState<Actualite[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editingItem, setEditingItem] = useState<Actualite | null>(null)
  const [viewingItem, setViewingItem] = useState<Actualite | null>(null)
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Actualite | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [filterPortee, setFilterPortee] = useState<"all" | ActualiteFormData["porter"]>("all")
  const [filterDuree, setFilterDuree] = useState<"all" | ActualiteFormData["duree"]>("all")
  const [filterStatut, setFilterStatut] = useState<"all" | "active" | "archived">("all")
  const [filterResource, setFilterResource] = useState<"all" | "none" | "lien" | "pdf">("all")
  const [dateFrom, setDateFrom] = useState<string>("")
  const [dateTo, setDateTo] = useState<string>("")
  const { toast } = useToast()
  const { register, handleSubmit, reset, control, watch, formState: { errors } } = useForm<ActualiteFormData>()

  const selectedResourceType = watch("type_resource")

  const filteredNews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const from = dateFrom ? new Date(dateFrom).getTime() : null
    const to = dateTo ? new Date(dateTo).getTime() : null

    return news.filter((item) => {
      const titre = (item.titre ?? "").toLowerCase()
      const contenu = (item.contenu ?? "").toLowerCase()
      const porter = (item.type ?? "") as any
      const duree = ((item as any).duree ?? "jamais") as any
      const archived = Boolean((item as any).archived)
      const typeResource = ((item as any).type_resource ?? "none") as any
      const itemDate = item.date ? new Date(item.date).getTime() : null

      if (q) {
        const match = titre.includes(q) || contenu.includes(q)
        if (!match) return false
      }

      if (filterPortee !== "all" && porter !== filterPortee) return false
      if (filterDuree !== "all" && duree !== filterDuree) return false

      if (filterStatut === "active" && archived) return false
      if (filterStatut === "archived" && !archived) return false

      if (filterResource !== "all") {
        if (filterResource === "none" && typeResource !== "none") return false
        if (filterResource === "lien" && typeResource !== "lien") return false
        if (filterResource === "pdf" && typeResource !== "pdf") return false
      }

      if (from !== null && itemDate !== null && itemDate < from) return false
      if (to !== null && itemDate !== null && itemDate > to) return false

      return true
    })
  }, [news, searchQuery, filterPortee, filterDuree, filterStatut, filterResource, dateFrom, dateTo])

  useEffect(() => {
    if (permissions.isLoading) return
    if (!canRead) {
      setIsLoading(false)
      return
    }
    fetchNews()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permissions.isLoading, canRead])

  const fetchNews = async () => {
    try {
      setIsLoading(true)
      const data = await DataService.getActualites()
      setNews(data)
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors du chargement des actualités",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleView = (item: Actualite) => {
    setViewingItem(item)
    setIsViewDialogOpen(true)
  }

  const onSubmit = async (data: ActualiteFormData) => {
    try {
      setIsSubmitting(true)
      const formData = new FormData()
      formData.append("titre", data.titre)
      formData.append("contenu", data.contenu)
      formData.append("date", data.date)
      formData.append("type", data.porter)
      formData.append("duree", data.duree)

      if (data.type_resource && data.type_resource !== "none") {
        formData.append("type_resource", data.type_resource)
      }

      if (data.type_resource === "lien") {
        if (data.lien_resource) {
          formData.append("lien_resource", data.lien_resource)
        }
      } else if (data.type_resource === "pdf") {
        const files = data.fichiers_resource ? Array.from(data.fichiers_resource) : []
        if (data.nombre_pdfs && files.length !== data.nombre_pdfs) {
          throw new Error(`Veuillez sélectionner exactement ${data.nombre_pdfs} fichier(s) PDF`)
        }
        files.forEach((f) => formData.append("fichiers_resource", f))
      }
      if (data.media && data.media[0]) {
        formData.append("media", data.media[0])
      }

      if (editingItem) {
        await DataService.updateActualite(editingItem.id, formData)
      } else {
        await DataService.createActualite(formData)
      }
      toast({
        title: "Succès",
        description: editingItem ? "Actualité modifiée avec succès" : "Actualité créée avec succès",
      })
      setIsDialogOpen(false)
      setEditingItem(null)
      reset()
      fetchNews()
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || (editingItem ? "Erreur lors de la modification de l'actualité" : "Erreur lors de la création de l'actualité"),
        variant: "destructive",
        className:
          "border-amber-200 bg-amber-50 text-amber-950 shadow-lg [&_[data-slot=toast-close]]:text-amber-800 [&_[data-slot=toast-close]]:opacity-100 [&_[data-slot=toast-close]]:hover:text-amber-950",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEdit = (item: Actualite) => {
    if (!canUpdate) return
    setEditingItem(item)
    reset({
      titre: item.titre,
      contenu: item.contenu,
      date: item.date,
      porter: item.type as ActualiteFormData["porter"],
      duree: ((item as any).duree ?? "jamais") as ActualiteFormData["duree"],
      type_resource: (item as any).type_resource ?? "none",
      lien_resource: (item as any).lien_resource ?? "",
      nombre_pdfs: (item as any).pdfs?.length ? (item as any).pdfs.length : undefined,
    } as any)
    setIsDialogOpen(true)
  }

  const handleDelete = async (item: Actualite) => {
    if (!canDelete) return
    setDeleteTarget(item)
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return

    try {
      setIsDeleting(true)
      await DataService.deleteActualite(deleteTarget.id)
      toast({
        title: "Succès",
        description: "Actualité supprimée avec succès",
      })
      setDeleteTarget(null)
      fetchNews()
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de la suppression de l'actualité",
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
            <h1 className="text-2xl md:text-3xl font-bold text-ajemiua-primary">Actualités</h1>
            <p className="text-ajemiua-muted-foreground text-sm md:text-base">
              {canCreate || canUpdate || canDelete ? "Gérez les actualités de l'association" : "Consultez les actualités de l'association"}
            </p>
          </div>
          {canCreate && (
            <Button
              onClick={() => {
                setEditingItem(null)
                reset()
                setIsDialogOpen(true)
              }}
              className="bg-ajemiua-primary text-ajemiua-primary-foreground hover:bg-ajemiua-accent"
            >
              <Plus className="w-5 h-5" />
              <span className="hidden sm:inline">Créer une actualité</span>
              <span className="sm:hidden">Créer</span>
            </Button>
          )}
        </div>


        <div className="bg-white rounded-lg shadow p-4 md:p-5 mb-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="text-sm font-semibold text-ajemiua-primary">Filtres avancés</div>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSearchQuery("")
                setFilterPortee("all")
                setFilterDuree("all")
                setFilterStatut("all")
                setFilterResource("all")
                setDateFrom("")
                setDateTo("")
              }}
            >
              Réinitialiser
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="filter_search">Recherche</Label>
              <Input
                id="filter_search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Titre ou contenu..."
              />
            </div>

            <div className="space-y-2">
              <Label>Portée</Label>
              <Select value={filterPortee} onValueChange={(v) => setFilterPortee(v as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Toutes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes</SelectItem>
                  <SelectItem value="Local">Local</SelectItem>
                  <SelectItem value="National">National</SelectItem>
                  <SelectItem value="International">International</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Durée</Label>
              <Select value={filterDuree} onValueChange={(v) => setFilterDuree(v as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Toutes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes</SelectItem>
                  <SelectItem value="jamais">jamais</SelectItem>
                  <SelectItem value="24h">24h</SelectItem>
                  <SelectItem value="7 jours">7 jours</SelectItem>
                  <SelectItem value="14 jours">14 jours</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Statut</Label>
              <Select value={filterStatut} onValueChange={(v) => setFilterStatut(v as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Tous" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous</SelectItem>
                  <SelectItem value="active">Actives</SelectItem>
                  <SelectItem value="archived">Archivées</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Ressource</Label>
              <Select value={filterResource} onValueChange={(v) => setFilterResource(v as any)}>
                <SelectTrigger>
                  <SelectValue placeholder="Toutes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes</SelectItem>
                  <SelectItem value="none">Aucune</SelectItem>
                  <SelectItem value="lien">Lien</SelectItem>
                  <SelectItem value="pdf">PDF</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="filter_date_from">Date début</Label>
                <Input id="filter_date_from" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="filter_date_to">Date fin</Label>
                <Input id="filter_date_to" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="mt-4 text-xs text-gray-500">
            {filteredNews.length} résultat(s) sur {news.length}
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
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Auteur</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Portée</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Durée</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Ressource</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Statut</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Date</th>
                  {(canUpdate || canDelete) && (
                    <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredNews.length === 0 ? (
                  <tr>
                    <td colSpan={(canUpdate || canDelete) ? 8 : 7} className="px-4 md:px-6 py-8 text-center text-gray-500">
                      Aucune actualité trouvée
                    </td>
                  </tr>
                ) : (
                  filteredNews.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm font-medium text-gray-900">{item.titre}</td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">{(item as any).user_display ?? (item as any).user}</td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600 capitalize">{item.type}</td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">{(item as any).duree ?? "jamais"}</td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">
                        {(item as any).type_resource === "lien"
                          ? "Lien"
                          : (item as any).type_resource === "pdf"
                            ? `PDF (${Array.isArray((item as any).pdfs) && (item as any).pdfs.length > 0 ? (item as any).pdfs.length : ((item as any).fichier_resource ? 1 : 0)})`
                            : "-"}
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">
                        {(item as any).archived ? "Archivée" : "Active"}
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">{new Date(item.date).toLocaleDateString("fr-FR")}</td>
                      {(canUpdate || canDelete) && (
                        <td className="px-4 md:px-6 py-4 text-xs md:text-sm">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleView(item)}
                              className="p-1 hover:bg-gray-100 rounded text-gray-700"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEdit(item)}
                              className="p-1 hover:bg-blue-100 rounded text-blue-600"
                              disabled={!canUpdate}
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(item)}
                              className="p-1 hover:bg-red-100 rounded text-red-600"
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

        {(canCreate || canUpdate) && (
          <Dialog
            open={isDialogOpen}
            onOpenChange={(open) => {
              if (!canCreate && !editingItem) return
              if (!canUpdate && editingItem) return
              setIsDialogOpen(open)
              if (!open) {
                setEditingItem(null)
                reset()
              }
            }}
          >
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingItem ? "Modifier une actualité" : "Créer une actualité"}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {Object.keys(errors).length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  Veuillez corriger les champs en rouge.
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="titre">Titre *</Label>
                <Input
                  id="titre"
                  {...register("titre", { required: "Le titre est requis" })}
                  placeholder="Titre de l'actualité"
                />
                {errors.titre && <p className="text-sm text-amber-700">{errors.titre.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="contenu">Contenu *</Label>
                <Textarea
                  id="contenu"
                  {...register("contenu", { required: "Le contenu est requis" })}
                  placeholder="Contenu de l'actualité"
                  rows={6}
                />
                {errors.contenu && <p className="text-sm text-amber-700">{errors.contenu.message}</p>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date">Date *</Label>
                  <Input
                    id="date"
                    type="date"
                    {...register("date", { required: "La date est requise" })}
                  />
                  {errors.date && <p className="text-sm text-amber-700">{errors.date.message}</p>}
                </div>

                <div className="space-y-2">
                  <Label>Portée *</Label>
                  <Controller
                    control={control}
                    name="porter"
                    rules={{ required: "La portée est requise" }}
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choisir la portée" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Local">Local</SelectItem>
                          <SelectItem value="National">National</SelectItem>
                          <SelectItem value="International">International</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.porter && <p className="text-sm text-amber-700">{errors.porter.message as any}</p>}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Durée *</Label>
                <Controller
                  control={control}
                  name="duree"
                  rules={{ required: "La durée est requise" }}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choisir la durée" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="jamais">jamais</SelectItem>
                        <SelectItem value="24h">24h</SelectItem>
                        <SelectItem value="7 jours">7 jours</SelectItem>
                        <SelectItem value="14 jours">14 jours</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.duree && <p className="text-sm text-amber-700">{errors.duree.message as any}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="media">Image *</Label>
                <Input
                  id="media"
                  type="file"
                  accept="image/*"
                  {...register("media", { required: "L'image est requise" })}
                />
                {errors.media && <p className="text-sm text-amber-700">{errors.media.message as any}</p>}
              </div>

              <div className="space-y-2">
                <Label>Type resource</Label>
                <Controller
                  control={control}
                  name="type_resource"
                  render={({ field }) => (
                    <Select
                      value={field.value ?? "none"}
                      onValueChange={(v) => field.onChange(v === "none" ? undefined : v)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choisir un type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Aucun</SelectItem>
                        <SelectItem value="lien">Lien</SelectItem>
                        <SelectItem value="pdf">PDF</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              {selectedResourceType === "lien" && (
                <div className="space-y-2">
                  <Label htmlFor="lien_resource">Lien resource *</Label>
                  <Input
                    id="lien_resource"
                    type="url"
                    placeholder="https://..."
                    {...register("lien_resource", {
                      required: "Le lien resource est requis",
                    })}
                  />
                  {errors.lien_resource && <p className="text-sm text-amber-700">{errors.lien_resource.message}</p>}
                </div>
              )}

              {selectedResourceType === "pdf" && (
                <div className="space-y-2">
                  <Label htmlFor="nombre_pdfs">Nombre de PDFs *</Label>
                  <Input
                    id="nombre_pdfs"
                    type="number"
                    min={1}
                    step={1}
                    {...register("nombre_pdfs", {
                      required: "Le nombre de PDFs est requis",
                      valueAsNumber: true,
                      min: { value: 1, message: "Minimum 1" },
                    })}
                  />
                  {errors.nombre_pdfs && <p className="text-sm text-amber-700">{errors.nombre_pdfs.message as any}</p>}

                  <Label htmlFor="fichiers_resource">Charger les fichiers *</Label>
                  <Input
                    id="fichiers_resource"
                    type="file"
                    accept="application/pdf"
                    multiple
                    {...register("fichiers_resource", {
                      required: "Les fichiers PDF sont requis",
                    })}
                  />
                  {errors.fichiers_resource && <p className="text-sm text-amber-700">{errors.fichiers_resource.message as any}</p>}
                </div>
              )}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsDialogOpen(false)
                    setEditingItem(null)
                    reset()
                  }}
                >
                  Annuler
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {editingItem ? "Modification..." : "Création..."}
                    </>
                  ) : (
                    editingItem ? "Modifier" : "Créer"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        )}

        <Dialog
          open={isViewDialogOpen}
          onOpenChange={(open) => {
            setIsViewDialogOpen(open)
            if (!open) {
              setViewingItem(null)
            }
          }}
        >
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Actualité</DialogTitle>
            </DialogHeader>
            {viewingItem && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="text-lg font-semibold text-gray-900">{viewingItem.titre}</div>
                  <div className="text-sm text-gray-600">
                    <span className="capitalize">{viewingItem.type}</span>
                    <span> · </span>
                    <span>{(viewingItem as any).archived ? "Archivée" : "Active"}</span>
                    <span> · </span>
                    <span>{new Date(viewingItem.date).toLocaleDateString("fr-FR")}</span>
                  </div>
                </div>

                {viewingItem.media && (
                  <img
                    src={DataService.getMediaUrl(viewingItem.media)}
                    alt={viewingItem.titre}
                    className="w-full max-h-80 object-contain bg-gray-50 rounded"
                  />
                )}

                <div className="whitespace-pre-wrap text-sm text-gray-800">{viewingItem.contenu}</div>

                {((viewingItem as any).type_resource === "lien" && (viewingItem as any).lien_resource) && (
                  <div className="space-y-1">
                    <div className="text-sm font-medium text-gray-900">Ressource</div>
                    <a
                      href={(viewingItem as any).lien_resource}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm text-ajemiua-primary hover:underline break-all"
                    >
                      {(viewingItem as any).lien_resource}
                    </a>
                  </div>
                )}

                {((viewingItem as any).type_resource === "pdf") && (
                  <div className="space-y-2">
                    <div className="text-sm font-medium text-gray-900">Ressource</div>
                    {Array.isArray((viewingItem as any).pdfs) && (viewingItem as any).pdfs.length > 0 ? (
                      <div className="flex flex-col gap-2">
                        {(viewingItem as any).pdfs.map((p: any, idx: number) => (
                          <a
                            key={p.id ?? idx}
                            href={DataService.getMediaUrl(p.fichier_url || p.fichier)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-ajemiua-primary text-ajemiua-primary-foreground hover:bg-ajemiua-accent h-9 px-4 py-2"
                          >
                            Télécharger le PDF {idx + 1}
                          </a>
                        ))}
                      </div>
                    ) : (
                      (viewingItem as any).fichier_resource_url || (viewingItem as any).fichier_resource ? (
                        <a
                          href={DataService.getMediaUrl((viewingItem as any).fichier_resource_url || (viewingItem as any).fichier_resource)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-ajemiua-primary text-ajemiua-primary-foreground hover:bg-ajemiua-accent h-9 px-4 py-2"
                        >
                          Télécharger le PDF
                        </a>
                      ) : null
                    )}
                  </div>
                )}

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsViewDialogOpen(false)}>
                    Fermer
                  </Button>
                </DialogFooter>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          title="Supprimer"
          description="Voulez-vous vraiment supprimer cette actualité ?"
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
