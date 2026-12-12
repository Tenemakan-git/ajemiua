"use client"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { useEffect, useMemo, useState } from "react"
import { Plus, Trash2, Loader2, Pencil } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { useForm } from "react-hook-form"
import { DataService } from "@/lib/api/data"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/contexts/AuthContext"
import { usePermissions } from "@/hooks/use-permissions"
import type { GalerieMedia } from "@/types"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"

type GalerieFormData = {
  titre: string
  description?: string
  type: "photo" | "video"
  image?: FileList
  video?: FileList
}

export default function DashboardGaleriePage() {
  const { user } = useAuth()
  const isAdmin = user?.is_admin ?? false

  const permissions = usePermissions()
  const canRead = isAdmin || (!permissions.isLoading && permissions.can("galerie:read"))
  const canCreate = isAdmin || (!permissions.isLoading && permissions.can("galerie:create"))
  const canUpdate = isAdmin || (!permissions.isLoading && permissions.can("galerie:update"))
  const canDelete = isAdmin || (!permissions.isLoading && permissions.can("galerie:delete"))

  const [items, setItems] = useState<GalerieMedia[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deletingItem, setDeletingItem] = useState<GalerieMedia | null>(null)
  const [previewItem, setPreviewItem] = useState<GalerieMedia | null>(null)
  const [editingItem, setEditingItem] = useState<GalerieMedia | null>(null)
  const [isUpdating, setIsUpdating] = useState(false)
  const [editForm, setEditForm] = useState({ titre: "", description: "" })
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState<"all" | "photo" | "video">("all")

  const { toast } = useToast()

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<GalerieFormData>({
    defaultValues: {
      type: "photo",
    },
  })

  const selectedType = watch("type")

  useEffect(() => {
    if (permissions.isLoading) return
    if (!canRead) {
      setIsLoading(false)
      return
    }
    fetchItems()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permissions.isLoading, canRead])

  const fetchItems = async () => {
    try {
      setIsLoading(true)
      const data = await DataService.getGalerieMedia()
      setItems(data)
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors du chargement de la galerie",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const openEdit = (it: GalerieMedia) => {
    if (!canUpdate) return
    setEditingItem(it)
    setEditForm({ titre: it.titre || "", description: it.description || "" })
  }

  const onUpdate = async () => {
    if (!editingItem) return
    try {
      setIsUpdating(true)
      const fd = new FormData()
      fd.append("titre", editForm.titre.trim())
      fd.append("description", editForm.description || "")
      await DataService.updateGalerieMedia(editingItem.id, fd)
      toast({ title: "Succès", description: "Média modifié" })
      setEditingItem(null)
      fetchItems()
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de la modification",
        variant: "destructive",
      })
    } finally {
      setIsUpdating(false)
    }
  }

  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const da = a.created_at ? new Date(a.created_at).getTime() : 0
      const db = b.created_at ? new Date(b.created_at).getTime() : 0
      return db - da
    })
  }, [items])

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase()
    return sortedItems.filter((it) => {
      if (typeFilter !== "all" && it.type !== typeFilter) return false
      if (!q) return true
      const hay = `${it.titre} ${it.description || ""}`.toLowerCase()
      return hay.includes(q)
    })
  }, [sortedItems, search, typeFilter])

  const onSubmit = async (data: GalerieFormData) => {
    try {
      setIsSubmitting(true)

      const formData = new FormData()
      formData.append("titre", data.titre)
      formData.append("type", data.type)
      if (data.description) {
        formData.append("description", data.description)
      }

      if (data.type === "photo") {
        const f = data.image?.[0]
        if (!f) throw new Error("Veuillez sélectionner une image")
        formData.append("image", f)
      }

      if (data.type === "video") {
        const f = data.video?.[0]
        if (!f) throw new Error("Veuillez sélectionner une vidéo")
        formData.append("video", f)
      }

      await DataService.createGalerieMedia(formData)

      toast({
        title: "Succès",
        description: "Média ajouté dans la galerie",
      })

      setIsDialogOpen(false)
      reset({ type: "photo" })
      fetchItems()
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de l'ajout",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const onDelete = async () => {
    if (!deletingItem) return
    try {
      setIsDeleting(true)
      await DataService.deleteGalerieMedia(deletingItem.id)
      toast({
        title: "Supprimé",
        description: "Média supprimé",
      })
      setDeletingItem(null)
      fetchItems()
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de la suppression",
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
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-ajemiua-primary">Galerie</h1>
            <p className="text-ajemiua-muted-foreground text-sm md:text-base">Ajoute des photos et vidéos pour la page publique.</p>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={fetchItems} disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Actualisation...
                </>
              ) : (
                "Actualiser"
              )}
            </Button>
            <Button
              onClick={() => setIsDialogOpen(true)}
              className="bg-ajemiua-primary hover:bg-ajemiua-accent"
              disabled={!canCreate}
            >
              <Plus className="h-4 w-4 mr-2" />
              Ajouter
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
          <div className="flex-1">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher (titre, description)..."
            />
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={typeFilter === "all" ? "default" : "outline"}
              onClick={() => setTypeFilter("all")}
              className={typeFilter === "all" ? "bg-ajemiua-primary hover:bg-ajemiua-accent" : ""}
            >
              Tous
            </Button>
            <Button
              type="button"
              variant={typeFilter === "photo" ? "default" : "outline"}
              onClick={() => setTypeFilter("photo")}
              className={typeFilter === "photo" ? "bg-ajemiua-primary hover:bg-ajemiua-accent" : ""}
            >
              Photos
            </Button>
            <Button
              type="button"
              variant={typeFilter === "video" ? "default" : "outline"}
              onClick={() => setTypeFilter("video")}
              className={typeFilter === "video" ? "bg-ajemiua-primary hover:bg-ajemiua-accent" : ""}
            >
              Vidéos
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-ajemiua-primary" />
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-6 text-gray-700">Aucun média pour le moment.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleItems.map((it) => (
              <div key={it.id} className="rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
                <div className="p-4 flex items-center justify-between gap-3 border-b border-gray-100">
                  <div className="min-w-0">
                    <div className="font-semibold text-gray-900 truncate">{it.titre}</div>
                    <div className="text-xs text-gray-500 truncate">{it.created_at ? new Date(it.created_at).toLocaleString("fr-FR") : ""}</div>
                  </div>
                  <Badge variant="secondary">{it.type === "video" ? "Vidéo" : "Photo"}</Badge>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewItem(it)}
                  className="w-full text-left"
                >
                  {it.type === "photo" && it.image ? (
                    <div className="bg-black/5">
                      <img src={it.image} alt={it.titre} className="w-full h-48 object-cover" loading="lazy" />
                    </div>
                  ) : it.type === "video" && it.video ? (
                    <div className="bg-black/5">
                      <video src={it.video} className="w-full h-48 object-cover" preload="metadata" />
                    </div>
                  ) : (
                    <div className="p-4 text-sm text-gray-600">Aperçu indisponible</div>
                  )}

                  {it.description ? <div className="p-4 text-sm text-gray-600">{it.description}</div> : null}
                </button>

                <div className="p-4 flex items-center justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(it)}
                    className="bg-transparent"
                    disabled={!canUpdate}
                  >
                    <Pencil className="h-4 w-4 mr-2" />
                    Modifier
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDeletingItem(it)}
                    className="bg-transparent"
                    disabled={!canDelete}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Supprimer
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog
        open={isDialogOpen}
        onOpenChange={(open) => {
          if (!canCreate) return
          setIsDialogOpen(open)
          if (!open) reset({ type: "photo" })
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Ajouter un média</DialogTitle>
          </DialogHeader>

          <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
            {Object.keys(errors).length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                Veuillez corriger les champs en rouge.
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="titre">Titre *</Label>
              <Input id="titre" {...register("titre", { required: "Titre requis" })} />
              {errors.titre ? <div className="text-xs text-amber-700">{errors.titre.message}</div> : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" rows={3} {...register("description")} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="type">Type *</Label>
              <select
                id="type"
                className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                {...register("type", { required: true })}
              >
                <option value="photo">Photo</option>
                <option value="video">Vidéo</option>
              </select>
            </div>

            {selectedType === "photo" ? (
              <div className="space-y-2">
                <Label htmlFor="image">Image *</Label>
                <Input
                  id="image"
                  type="file"
                  accept="image/*"
                  {...register("image", {
                    validate: (v) =>
                      selectedType !== "photo" || (v && v.length > 0) || "Veuillez sélectionner une image",
                  })}
                />
                {errors.image ? <div className="text-xs text-amber-700">{errors.image.message as any}</div> : null}
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="video">Vidéo *</Label>
                <Input
                  id="video"
                  type="file"
                  accept="video/*"
                  {...register("video", {
                    validate: (v) =>
                      selectedType !== "video" || (v && v.length > 0) || "Veuillez sélectionner une vidéo",
                  })}
                />
                {errors.video ? <div className="text-xs text-amber-700">{errors.video.message as any}</div> : null}
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-ajemiua-primary hover:bg-ajemiua-accent">
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Envoi...
                  </>
                ) : (
                  "Ajouter"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deletingItem}
        onOpenChange={(open) => {
          if (!open) setDeletingItem(null)
        }}
        title="Supprimer"
        description="Supprimer définitivement ce média ?"
        cancelText="Annuler"
        confirmText="Supprimer"
        confirmVariant="default"
        confirmClassName="bg-ajemiua-primary hover:bg-ajemiua-accent"
        isLoading={isDeleting}
        onConfirm={onDelete}
      />

      <Dialog
        open={!!previewItem}
        onOpenChange={(open) => {
          if (!open) setPreviewItem(null)
        }}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{previewItem?.titre || "Aperçu"}</DialogTitle>
          </DialogHeader>
          {previewItem ? (
            <div className="space-y-3">
              {previewItem.type === "photo" && previewItem.image ? (
                <img src={previewItem.image} alt={previewItem.titre} className="w-full max-h-[70vh] object-contain rounded-md" />
              ) : previewItem.type === "video" && previewItem.video ? (
                <video src={previewItem.video} className="w-full max-h-[70vh] rounded-md" controls preload="metadata" />
              ) : (
                <div className="text-sm text-gray-600">Aperçu indisponible</div>
              )}
              {previewItem.description ? <div className="text-sm text-gray-700">{previewItem.description}</div> : null}
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPreviewItem(null)}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!editingItem}
        onOpenChange={(open) => {
          if (!open) {
            setEditingItem(null)
            setEditForm({ titre: "", description: "" })
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Modifier le média</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit_titre">Titre *</Label>
              <Input
                id="edit_titre"
                value={editForm.titre}
                onChange={(e) => setEditForm((p) => ({ ...p, titre: e.target.value }))}
                disabled={isUpdating}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit_description">Description</Label>
              <Textarea
                id="edit_description"
                rows={3}
                value={editForm.description}
                onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                disabled={isUpdating}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setEditingItem(null)
                setEditForm({ titre: "", description: "" })
              }}
              disabled={isUpdating}
            >
              Annuler
            </Button>
            <Button
              type="button"
              onClick={onUpdate}
              className="bg-ajemiua-primary hover:bg-ajemiua-accent"
              disabled={isUpdating || !editForm.titre.trim()}
            >
              {isUpdating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Enregistrement...
                </>
              ) : (
                "Enregistrer"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  )
}
