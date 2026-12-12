"use client"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { useMemo, useState, useEffect } from "react"
import { Plus, Edit2, Trash2, Loader2, Users } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useForm } from "react-hook-form"
import { DataService } from "@/lib/api/data"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/contexts/AuthContext"
import { usePermissions } from "@/hooks/use-permissions"
import type { Evenement, InscriptionEvenement } from "@/types"

interface EvenementFormData {
  titre: string
  description: string
  date_debut: string
  date_fin?: string
  timezone?: string
  lieu_nom?: string
  lieu_adresse?: string
  statut?: string
  visibilite?: string
  type: string
  media?: FileList
  type_resource?: "lien" | "pdf" | "none"
  lien_resource?: string
  nombre_pdfs?: number
  fichiers_resource?: FileList
}

export default function EventsPage() {
  const { user } = useAuth()
  const isAdmin = user?.is_admin ?? false
  const permissions = usePermissions()
  const canRead = isAdmin || (!permissions.isLoading && permissions.can("events:read"))
  const canCreate = isAdmin || (!permissions.isLoading && permissions.can("events:create"))
  const canUpdate = isAdmin || (!permissions.isLoading && permissions.can("events:update"))
  const canDelete = isAdmin || (!permissions.isLoading && permissions.can("events:delete"))

  const [events, setEvents] = useState<Evenement[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [search, setSearch] = useState("")
  const [editingEvent, setEditingEvent] = useState<Evenement | null>(null)
  const [deletingEvent, setDeletingEvent] = useState<Evenement | null>(null)
  const [inscritsEvent, setInscritsEvent] = useState<Evenement | null>(null)
  const [inscrits, setInscrits] = useState<InscriptionEvenement[]>([])
  const [isLoadingInscrits, setIsLoadingInscrits] = useState(false)
  const { toast } = useToast()
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<EvenementFormData>()
  
  const selectedResourceType = watch("type_resource")

  useEffect(() => {
    if (permissions.isLoading) return
    if (!canRead) {
      setIsLoading(false)
      return
    }
    fetchEvents()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permissions.isLoading, canRead])

  const toDateTimeLocal = (value?: string | null): string => {
    if (!value) return ""
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return ""
    const pad = (n: number) => String(n).padStart(2, "0")
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  const openInscrits = async (event: Evenement) => {
    if (!canRead) return
    try {
      setInscritsEvent(event)
      setInscrits([])
      setIsLoadingInscrits(true)
      const data = await DataService.getInscriptionsEvenement(event.id)
      setInscrits(data)
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors du chargement des inscrits",
        className: "border-amber-300 bg-amber-50 text-amber-950",
      })
    } finally {
      setIsLoadingInscrits(false)
    }
  }

  const inscritsStats = useMemo(() => {
    const total = inscrits.length
    const membres = inscrits.filter((i) => !!i.user).length
    const publics = total - membres
    return { total, membres, publics }
  }, [inscrits])

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase()
    const base = q
      ? events.filter((e) => {
          const hay = [
            e.titre,
            e.type,
            e.statut,
            e.visibilite,
            e.lieu_nom,
            e.lieu_adresse,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
          return hay.includes(q)
        })
      : events

    return [...base].sort((a, b) => {
      const da = new Date(a.date_debut || a.date)
      const db = new Date(b.date_debut || b.date)
      return db.getTime() - da.getTime()
    })
  }, [events, search])

  const fetchEvents = async () => {
    try {
      setIsLoading(true)
      const data = await DataService.getEvenements()
      setEvents(data)
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors du chargement des événements",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const onSubmit = async (data: EvenementFormData) => {
    if (!canCreate) return
    try {
      setIsSubmitting(true)
      const formData = new FormData()
      formData.append("titre", data.titre)
      formData.append("description", data.description)
      const dateDebut = data.date_debut
      const dateFallback = dateDebut.split("T")[0]
      formData.append("date", dateFallback)
      formData.append("date_debut", dateDebut)
      if (data.date_fin) {
        formData.append("date_fin", data.date_fin)
      }
      if (data.timezone) {
        formData.append("timezone", data.timezone)
      }
      formData.append("type", data.type)
      if (data.statut) {
        formData.append("statut", data.statut)
      }
      if (data.visibilite) {
        formData.append("visibilite", data.visibilite)
      }
      if (data.lieu_nom) {
        formData.append("lieu_nom", data.lieu_nom)
      }
      if (data.lieu_adresse) {
        formData.append("lieu_adresse", data.lieu_adresse)
      }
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

      await DataService.createEvenement(formData)
      toast({
        title: "Succès",
        description: "Événement créé avec succès",
      })
      setIsDialogOpen(false)
      reset()
      fetchEvents()
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de la création de l'événement",
        className: "border-amber-300 bg-amber-50 text-amber-950",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const openEdit = (event: Evenement) => {
    if (!canUpdate) return
    setEditingEvent(event)
    setIsEditDialogOpen(true)
    reset({
      titre: event.titre,
      description: event.description,
      date_debut: toDateTimeLocal(event.date_debut || null),
      date_fin: toDateTimeLocal(event.date_fin || null),
      timezone: event.timezone || "",
      type: event.type,
      type_resource: (event as any).type_resource ?? "none",
      lien_resource: (event as any).lien_resource ?? "",
      nombre_pdfs: (event as any).pdfs?.length ? (event as any).pdfs.length : undefined,
      statut: event.statut || "active",
      visibilite: event.visibilite || "public",
      lieu_nom: event.lieu_nom || "",
      lieu_adresse: event.lieu_adresse || "",
    })
  }

  const onSubmitEdit = async (data: EvenementFormData) => {
    if (!editingEvent) return
    if (!canUpdate) return
    try {
      setIsSubmitting(true)
      const formData = new FormData()
      formData.append("titre", data.titre)
      formData.append("description", data.description)
      const dateDebut = data.date_debut
      const dateFallback = dateDebut.split("T")[0]
      formData.append("date", dateFallback)
      formData.append("date_debut", dateDebut)
      if (data.date_fin) {
        formData.append("date_fin", data.date_fin)
      }
      if (data.timezone) {
        formData.append("timezone", data.timezone)
      }
      formData.append("type", data.type)
      if (data.statut) {
        formData.append("statut", data.statut)
      }
      if (data.visibilite) {
        formData.append("visibilite", data.visibilite)
      }
      if (data.lieu_nom) {
        formData.append("lieu_nom", data.lieu_nom)
      }
      if (data.lieu_adresse) {
        formData.append("lieu_adresse", data.lieu_adresse)
      }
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

      await DataService.updateEvenement(editingEvent.id, formData)
      toast({
        title: "Succès",
        description: "Événement modifié avec succès",
      })
      setIsEditDialogOpen(false)
      setEditingEvent(null)
      reset()
      fetchEvents()
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de la modification de l'événement",
        className: "border-amber-300 bg-amber-50 text-amber-950",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const confirmDelete = async () => {
    if (!deletingEvent) return
    if (!canDelete) return
    try {
      setIsSubmitting(true)
      await DataService.deleteEvenement(deletingEvent.id)
      toast({
        title: "Supprimé",
        description: "Événement supprimé",
      })
      setDeletingEvent(null)
      fetchEvents()
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de la suppression de l'événement",
        className: "border-amber-300 bg-amber-50 text-amber-950",
      })
    } finally {
      setIsSubmitting(false)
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
            <h1 className="text-2xl md:text-3xl font-bold text-ajemiua-primary">Événements</h1>
            <p className="text-ajemiua-muted-foreground text-sm md:text-base">
              {isAdmin ? "Gérez les événements de l'association" : "Consultez les événements de l'association"}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher (titre, type, lieu, statut...)"
              className="sm:w-[320px]"
            />
          {canCreate && (
            <Button
              onClick={() => setIsDialogOpen(true)}
              className="bg-ajemiua-primary text-ajemiua-primary-foreground hover:bg-ajemiua-accent"
            >
              <Plus className="w-5 h-5" />
              <span className="hidden sm:inline">Créer un événement</span>
              <span className="sm:hidden">Créer</span>
            </Button>
          )}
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
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Événement</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Début</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Lieu</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Statut</th>
                  {(canUpdate || canDelete) && (
                    <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredEvents.length === 0 ? (
                  <tr>
                    <td colSpan={(canUpdate || canDelete) ? 5 : 4} className="px-4 md:px-6 py-8 text-center text-gray-500">
                      Aucun événement trouvé
                    </td>
                  </tr>
                ) : (
                  filteredEvents.map((event) => (
                    <tr key={event.id} className="hover:bg-gray-50">
                      <td className="px-4 md:px-6 py-4">
                        <div className="flex flex-col gap-1">
                          <div className="text-xs md:text-sm font-medium text-gray-900">{event.titre}</div>
                          <div className="text-xs text-gray-600 capitalize">{event.type}</div>
                        </div>
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">
                        {new Date(event.date_debut || event.date).toLocaleString("fr-FR", {
                          year: "numeric",
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600">
                        {[event.lieu_nom, event.lieu_adresse].filter(Boolean).join(" • ") || "—"}
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm">
                        <div className="flex flex-wrap gap-2">
                          <Badge variant={event.statut === "archive" ? "outline" : "secondary"}>
                            {event.statut === "archive" ? "archivé" : "actif"}
                          </Badge>
                          <Badge variant={event.visibilite === "membres" ? "outline" : "default"}>
                            {event.visibilite || "public"}
                          </Badge>
                        </div>
                      </td>
                      {(canUpdate || canDelete) && (
                        <td className="px-4 md:px-6 py-4 text-xs md:text-sm">
                          <div className="flex items-center gap-2">
                            <div className="flex flex-col items-center">
                              <button
                                className="p-1 hover:bg-gray-100 rounded text-gray-700"
                                onClick={() => openInscrits(event)}
                                title="Voir les inscrits"
                              >
                                <Users className="w-4 h-4" />
                              </button>
                              <div className="text-[10px] leading-3 text-gray-600">
                                {event.inscriptions_count ?? 0}
                              </div>
                            </div>
                            <button
                              className="p-1 hover:bg-blue-100 rounded text-blue-600"
                              onClick={() => openEdit(event)}
                              disabled={!canUpdate}
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              className="p-1 hover:bg-red-100 rounded text-red-600"
                              onClick={() => setDeletingEvent(event)}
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

        {canCreate && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Créer un événement</DialogTitle>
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
                  placeholder="Titre de l'événement"
                />
                {errors.titre && <p className="text-sm text-amber-700">{errors.titre.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  {...register("description", { required: "La description est requise" })}
                  placeholder="Description de l'événement"
                  rows={6}
                />
                {errors.description && <p className="text-sm text-amber-700">{errors.description.message}</p>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date_debut">Date & heure de début *</Label>
                  <Input
                    id="date_debut"
                    type="datetime-local"
                    {...register("date_debut", { required: "La date et l'heure de début sont requises" })}
                  />
                  {errors.date_debut && <p className="text-sm text-amber-700">{errors.date_debut.message}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date_fin">Date & heure de fin</Label>
                  <Input
                    id="date_fin"
                    type="datetime-local"
                    {...register("date_fin")}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="type">Type *</Label>
                  <Input
                    id="type"
                    {...register("type", { required: "Le type est requis" })}
                    placeholder="ex: conference, cours"
                  />
                  {errors.type && <p className="text-sm text-amber-700">{errors.type.message}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Input
                    id="timezone"
                    {...register("timezone")}
                    placeholder="ex: Africa/Abidjan"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="statut">Statut</Label>
                  <Select
                    value={watch("statut") || "active"}
                    onValueChange={(v) => setValue("statut", v)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Statut" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">actif</SelectItem>
                      <SelectItem value="archive">archivé</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="visibilite">Visibilité</Label>
                  <Select
                    value={watch("visibilite") || "public"}
                    onValueChange={(v) => setValue("visibilite", v)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Visibilité" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="public">public</SelectItem>
                      <SelectItem value="membres">membres</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="lieu_nom">Lieu (nom)</Label>
                  <Input
                    id="lieu_nom"
                    {...register("lieu_nom")}
                    placeholder="ex: Amphi A"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lieu_adresse">Lieu (adresse)</Label>
                  <Input
                    id="lieu_adresse"
                    {...register("lieu_adresse")}
                    placeholder="Adresse"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="media">Image</Label>
                <Input
                  id="media"
                  type="file"
                  accept="image/*"
                  {...register("media")}
                />
              </div>

              <div className="space-y-2">
                <Label>Type resource</Label>
                <Select
                  value={watch("type_resource") || "none"}
                  onValueChange={(v) => setValue("type_resource", v as any)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choisir un type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Aucun</SelectItem>
                    <SelectItem value="lien">Lien</SelectItem>
                    <SelectItem value="pdf">PDF</SelectItem>
                  </SelectContent>
                </Select>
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
                  {errors.lien_resource && (
                    <p className="text-sm text-amber-700">{errors.lien_resource.message}</p>
                  )}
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
                  {errors.nombre_pdfs && (
                    <p className="text-sm text-amber-700">{errors.nombre_pdfs.message as any}</p>
                  )}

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
                  {errors.fichiers_resource && (
                    <p className="text-sm text-amber-700">{errors.fichiers_resource.message as any}</p>
                  )}
                </div>
              )}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsDialogOpen(false)
                    reset()
                  }}
                >
                  Annuler
                </Button>
                <Button type="submit" disabled={isSubmitting}>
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
            </form>
          </DialogContent>
        </Dialog>
        )}

        {canUpdate && (
          <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Modifier un événement</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit(onSubmitEdit)} className="space-y-4">
                {Object.keys(errors).length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                    Veuillez corriger les champs en rouge.
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="edit_titre">Titre *</Label>
                  <Input
                    id="edit_titre"
                    {...register("titre", { required: "Le titre est requis" })}
                    placeholder="Titre de l'événement"
                  />
                  {errors.titre && <p className="text-sm text-amber-700">{errors.titre.message}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit_description">Description *</Label>
                  <Textarea
                    id="edit_description"
                    {...register("description", { required: "La description est requise" })}
                    placeholder="Description de l'événement"
                    rows={6}
                  />
                  {errors.description && <p className="text-sm text-amber-700">{errors.description.message}</p>}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit_date_debut">Date & heure de début *</Label>
                    <Input
                      id="edit_date_debut"
                      type="datetime-local"
                      {...register("date_debut", { required: "La date et l'heure de début sont requises" })}
                    />
                    {errors.date_debut && <p className="text-sm text-amber-700">{errors.date_debut.message}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit_date_fin">Date & heure de fin</Label>
                    <Input
                      id="edit_date_fin"
                      type="datetime-local"
                      {...register("date_fin")}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit_type">Type *</Label>
                    <Input
                      id="edit_type"
                      {...register("type", { required: "Le type est requis" })}
                      placeholder="ex: conference, cours"
                    />
                    {errors.type && <p className="text-sm text-amber-700">{errors.type.message}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit_timezone">Timezone</Label>
                    <Input
                      id="edit_timezone"
                      {...register("timezone")}
                      placeholder="ex: Africa/Abidjan"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Statut</Label>
                    <Select
                      value={watch("statut") || "active"}
                      onValueChange={(v) => setValue("statut", v)}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Statut" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">actif</SelectItem>
                        <SelectItem value="archive">archivé</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Visibilité</Label>
                    <Select
                      value={watch("visibilite") || "public"}
                      onValueChange={(v) => setValue("visibilite", v)}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Visibilité" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="public">public</SelectItem>
                        <SelectItem value="membres">membres</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit_lieu_nom">Lieu (nom)</Label>
                    <Input
                      id="edit_lieu_nom"
                      {...register("lieu_nom")}
                      placeholder="ex: Amphi A"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit_lieu_adresse">Lieu (adresse)</Label>
                    <Input
                      id="edit_lieu_adresse"
                      {...register("lieu_adresse")}
                      placeholder="Adresse"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit_media">Remplacer l'image</Label>
                  <Input
                    id="edit_media"
                    type="file"
                    accept="image/*"
                    {...register("media")}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Type resource</Label>
                  <Select
                    value={watch("type_resource") || "none"}
                    onValueChange={(v) => setValue("type_resource", v as any)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Choisir un type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Aucun</SelectItem>
                      <SelectItem value="lien">Lien</SelectItem>
                      <SelectItem value="pdf">PDF</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {selectedResourceType === "lien" && (
                  <div className="space-y-2">
                    <Label htmlFor="edit_lien_resource">Lien resource *</Label>
                    <Input
                      id="edit_lien_resource"
                      type="url"
                      placeholder="https://..."
                      {...register("lien_resource", {
                        required: "Le lien resource est requis",
                      })}
                    />
                    {errors.lien_resource && (
                      <p className="text-sm text-amber-700">{errors.lien_resource.message}</p>
                    )}
                  </div>
                )}

                {selectedResourceType === "pdf" && (
                  <div className="space-y-2">
                    <Label htmlFor="edit_nombre_pdfs">Nombre de PDFs *</Label>
                    <Input
                      id="edit_nombre_pdfs"
                      type="number"
                      min={1}
                      step={1}
                      {...register("nombre_pdfs", {
                        required: "Le nombre de PDFs est requis",
                        valueAsNumber: true,
                        min: { value: 1, message: "Minimum 1" },
                      })}
                    />
                    {errors.nombre_pdfs && (
                      <p className="text-sm text-amber-700">{errors.nombre_pdfs.message as any}</p>
                    )}

                    <Label htmlFor="edit_fichiers_resource">Charger les fichiers *</Label>
                    <Input
                      id="edit_fichiers_resource"
                      type="file"
                      accept="application/pdf"
                      multiple
                      {...register("fichiers_resource", {
                        required: "Les fichiers PDF sont requis",
                      })}
                    />
                    {errors.fichiers_resource && (
                      <p className="text-sm text-amber-700">{errors.fichiers_resource.message as any}</p>
                    )}
                  </div>
                )}

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsEditDialogOpen(false)
                      setEditingEvent(null)
                      reset()
                    }}
                  >
                    Annuler
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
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
              </form>
            </DialogContent>
          </Dialog>
        )}

        <Dialog open={!!deletingEvent} onOpenChange={(open) => (!open ? setDeletingEvent(null) : null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Supprimer l'événement ?</DialogTitle>
            </DialogHeader>
            <div className="text-sm text-gray-600">
              Cette action est irréversible.
              {deletingEvent ? `\n\n${deletingEvent.titre}` : ""}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDeletingEvent(null)}>
                Annuler
              </Button>
              <Button type="button" variant="destructive" onClick={confirmDelete} disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Suppression...
                  </>
                ) : (
                  "Supprimer"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={!!inscritsEvent} onOpenChange={(open) => (!open ? setInscritsEvent(null) : null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden" showCloseButton={false}>
            <div className="sticky top-0 z-10 -mx-6 -mt-6 mb-3 flex items-start justify-between border-b bg-background px-6 py-4">
              <DialogHeader className="gap-1">
                <DialogTitle>
                  Inscrits{inscritsEvent ? ` — ${inscritsEvent.titre}` : ""}
                </DialogTitle>
              </DialogHeader>

              <DialogClose className="text-gray-600 hover:text-gray-900">
                <span className="sr-only">Close</span>
                ✕
              </DialogClose>
            </div>

            <div className="max-h-[calc(90vh-80px)] overflow-y-auto">
              {isLoadingInscrits ? (
                <div className="flex justify-center items-center p-8">
                  <Loader2 className="h-8 w-8 animate-spin text-ajemiua-primary" />
                </div>
              ) : inscrits.length === 0 ? (
                <div className="px-6 pb-6 text-gray-700">Aucun inscrit.</div>
              ) : (
                <div className="px-6 pb-6 overflow-x-auto">
                  <div className="mb-3 text-sm text-gray-700">
                    Total: <span className="font-medium">{inscritsStats.total}</span> — Membres: <span className="font-medium">{inscritsStats.membres}</span> — Public: <span className="font-medium">{inscritsStats.publics}</span>
                  </div>
                  <table className="w-full min-w-[640px]">
                    <thead className="bg-ajemiua-muted border-b border-gray-200">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-ajemiua-primary">Inscrit</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-ajemiua-primary">Matricule</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-ajemiua-primary">Téléphone</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-ajemiua-primary">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {inscrits.map((i) => {
                        const identite = i.user_display || i.nom_complet || "—"
                        const matricule = i.user_matricule || "—"
                        const tel = i.telephone || i.user_telephone || "—"
                        const created = i.created_at
                          ? new Date(i.created_at).toLocaleString("fr-FR", {
                              year: "numeric",
                              month: "2-digit",
                              day: "2-digit",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "—"

                        return (
                          <tr key={i.id}>
                            <td className="px-4 py-3 text-xs md:text-sm font-medium text-gray-900">{identite}</td>
                            <td className="px-4 py-3 text-xs md:text-sm text-gray-700">{matricule}</td>
                            <td className="px-4 py-3 text-xs md:text-sm text-gray-700">{tel}</td>
                            <td className="px-4 py-3 text-xs md:text-sm text-gray-700">{created}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  )
}
