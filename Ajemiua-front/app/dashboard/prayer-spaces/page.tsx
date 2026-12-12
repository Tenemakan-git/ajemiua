"use client"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { useAuth } from "@/contexts/AuthContext"
import { DataService } from "@/lib/api/data"
import type { PrayerSpace } from "@/types"
import { useEffect, useMemo, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { Plus, Trash2, Loader2 } from "lucide-react"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { useForm } from "react-hook-form"
import { useToast } from "@/hooks/use-toast"
import { usePermissions } from "@/hooks/use-permissions"

type PrayerSpaceFormData = {
  name: string
  campus: string
  location: string
  description: string
  capacity?: number
  latitude?: number
  longitude?: number
  map_url: string
  facilities: string
  images: string
  is_active: boolean
}

const toNumberOrUndefined = (value: unknown): number | undefined => {
  if (value === null || value === undefined) return undefined
  const n = Number(value)
  if (Number.isNaN(n)) return undefined
  return n
}

const round6 = (n: number) => {
  return Number(n.toFixed(6))
}

const LocationPicker = dynamic(
  () => import("@/components/maps/location-picker").then((m) => m.LocationPicker),
  { ssr: false }
)

export default function DashboardPrayerSpacesPage() {
  const { user } = useAuth()
  const isAdmin = user?.is_admin ?? false
  const { toast } = useToast()

  const permissions = usePermissions()
  const canRead = isAdmin || (!permissions.isLoading && permissions.can("prayer_spaces:read"))
  const canCreate = isAdmin || (!permissions.isLoading && permissions.can("prayer_spaces:create"))
  const canUpdate = isAdmin || (!permissions.isLoading && permissions.can("prayer_spaces:update"))
  const canDelete = isAdmin || (!permissions.isLoading && permissions.can("prayer_spaces:delete"))

  const [items, setItems] = useState<PrayerSpace[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editingItem, setEditingItem] = useState<PrayerSpace | null>(null)
  const [deletingItem, setDeletingItem] = useState<PrayerSpace | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PrayerSpaceFormData>({
    defaultValues: {
      is_active: true,
      facilities: "Ablutions, Tapis de prière",
      images: "",
      map_url: "",
    },
  })

  const latitude = watch("latitude")
  const longitude = watch("longitude")
  const mapUrl = watch("map_url")
  const locationValue = watch("location")

  const lastAutoMapUrlRef = useRef<string | null>(null)
  const isMapUrlManualRef = useRef(false)
  const lastAutoLocationRef = useRef<string | null>(null)
  const isLocationManualRef = useRef(false)

  const fetchItems = async () => {
    try {
      setIsLoading(true)
      const data = await DataService.getPrayerSpaces()
      setItems(data)
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors du chargement des espaces",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (permissions.isLoading) return
    if (!canRead) {
      setIsLoading(false)
      return
    }
    fetchItems()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permissions.isLoading, canRead])

  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const campusA = (a.campus || "").toLowerCase()
      const campusB = (b.campus || "").toLowerCase()
      if (campusA !== campusB) return campusA.localeCompare(campusB, "fr")
      return (a.name || "").localeCompare(b.name || "", "fr")
    })
  }, [items])

  const openCreate = () => {
    if (!canCreate) return
    setEditingItem(null)
    lastAutoMapUrlRef.current = null
    isMapUrlManualRef.current = false
    lastAutoLocationRef.current = null
    isLocationManualRef.current = false
    reset({
      name: "",
      campus: "",
      location: "",
      description: "",
      capacity: undefined,
      latitude: undefined,
      longitude: undefined,
      map_url: "",
      facilities: "Ablutions, Tapis de prière",
      images: "",
      is_active: true,
    })
    setIsDialogOpen(true)
  }

  const openEdit = (it: PrayerSpace) => {
    if (!canUpdate) return
    setEditingItem(it)
    lastAutoMapUrlRef.current = null
    isMapUrlManualRef.current = false
    lastAutoLocationRef.current = null
    isLocationManualRef.current = false
    reset({
      name: it.name,
      campus: it.campus,
      location: it.location,
      description: it.description || "",
      capacity: it.capacity,
      latitude: it.latitude !== undefined && it.latitude !== null ? Number(it.latitude) : undefined,
      longitude: it.longitude !== undefined && it.longitude !== null ? Number(it.longitude) : undefined,
      map_url: it.map_url || "",
      facilities: (it.facilities || []).join(", "),
      images: (it.images || []).join(", "),
      is_active: true,
    })
    setIsDialogOpen(true)
  }

  const onSubmit = async (data: PrayerSpaceFormData) => {
    try {
      setIsSubmitting(true)

      const facilities = (data.facilities || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)

      const images = (data.images || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)

      const payload: Partial<PrayerSpace> & { is_active?: boolean } = {
        name: data.name,
        campus: data.campus,
        location: data.location,
        description: data.description,
        capacity: toNumberOrUndefined(data.capacity),
        latitude: toNumberOrUndefined(data.latitude) ?? null,
        longitude: toNumberOrUndefined(data.longitude) ?? null,
        map_url: String(data.map_url || ""),
        facilities,
        images,
        ...(data.is_active !== undefined ? { is_active: Boolean(data.is_active) } : {}),
      }

      if (editingItem) {
        await DataService.updatePrayerSpace(editingItem.id, payload)
        toast({ title: "Succès", description: "Espace modifié" })
      } else {
        await DataService.createPrayerSpace(payload)
        toast({ title: "Succès", description: "Espace créé" })
      }
      setIsDialogOpen(false)
      setEditingItem(null)
      fetchItems()
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de l'enregistrement",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const onDelete = async () => {
    if (!deletingItem) return
    try {
      await DataService.deletePrayerSpace(deletingItem.id)
      toast({ title: "Supprimé", description: "Espace supprimé" })
      setDeletingItem(null)
      fetchItems()
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors de la suppression",
        variant: "destructive",
      })
    }
  }

  if (permissions.isLoading) {
    return (
      <DashboardLayout>
        <div className="p-4 md:p-6 lg:p-8">
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-6 text-center">
            <p className="text-gray-700 font-semibold">Chargement des permissions...</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  if (!canRead) {
    return (
      <DashboardLayout>
        <div className="p-4 md:p-6 lg:p-8">
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-center">
            <p className="text-amber-800 font-semibold">Accès refusé</p>
            <p className="text-amber-700 text-sm mt-2">Vous n'avez pas la permission d'accéder à cette page.</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="p-4 md:p-6 lg:p-8">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-ajemiua-primary">Espaces de prière</h1>
            <p className="text-ajemiua-muted-foreground text-sm md:text-base">Gère les lieux affichés sur la page publique.</p>
          </div>
          <Button onClick={openCreate} className="bg-ajemiua-primary hover:bg-ajemiua-accent" disabled={!canCreate}>
            <Plus className="h-4 w-4 mr-2" />
            Ajouter
          </Button>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-ajemiua-primary" />
          </div>
        ) : sortedItems.length === 0 ? (
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-6 text-gray-700">Aucun espace pour le moment.</div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="bg-ajemiua-muted border-b border-gray-200">
                <tr>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Nom</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Campus</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Emplacement</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Capacité</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Équipements</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {sortedItems.map((it) => (
                  <tr key={String(it.id)} className="hover:bg-gray-50">
                    <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-900 font-medium">{it.name}</td>
                    <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-700">{it.campus}</td>
                    <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-700">{it.location}</td>
                    <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-700">{it.capacity ?? "—"}</td>
                    <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-700">{(it.facilities || []).slice(0, 3).join(", ")}{(it.facilities || []).length > 3 ? "…" : ""}</td>
                    <td className="px-4 md:px-6 py-4 text-xs md:text-sm">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEdit(it)}
                          className="bg-transparent"
                          disabled={!canUpdate}
                        >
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog
        open={isDialogOpen}
        onOpenChange={(open) => {
          if (!canCreate && !editingItem) return
          if (!canUpdate && editingItem) return
          setIsDialogOpen(open)
          if (!open) setEditingItem(null)
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingItem ? "Modifier" : "Ajouter"}</DialogTitle>
          </DialogHeader>

          <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
            <div className="space-y-2">
              <Label htmlFor="name">Nom *</Label>
              <Input id="name" {...register("name", { required: "Nom requis" })} />
              {errors.name ? <div className="text-xs text-amber-700">{errors.name.message}</div> : null}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="campus">Campus *</Label>
                <Input id="campus" {...register("campus", { required: "Campus requis" })} />
                {errors.campus ? <div className="text-xs text-amber-700">{errors.campus.message}</div> : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="capacity">Capacité</Label>
                <Input id="capacity" type="number" min={0} {...register("capacity", { valueAsNumber: true })} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Emplacement *</Label>
              <Input
                id="location"
                {...register("location", {
                  required: "Emplacement requis",
                  onChange: () => {
                    isLocationManualRef.current = true
                  },
                })}
              />
              {errors.location ? <div className="text-xs text-amber-700">{errors.location.message}</div> : null}
            </div>

            <div className="space-y-2">
              <Label>Position GPS (clique sur la carte)</Label>
              <LocationPicker
                value={
                  typeof latitude === "number" && typeof longitude === "number"
                    ? { lat: latitude, lng: longitude }
                    : null
                }
                onChange={(next) => {
                  const lat = round6(Number(next.lat))
                  const lng = round6(Number(next.lng))
                  setValue("latitude", lat, { shouldDirty: true })
                  setValue("longitude", lng, { shouldDirty: true })
                  const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`

                  const label = typeof next.label === "string" ? next.label : ""
                  const canAutoUpdateLocation =
                    label && !isLocationManualRef.current && (!locationValue || locationValue === lastAutoLocationRef.current)
                  if (canAutoUpdateLocation) {
                    setValue("location", label, { shouldDirty: true })
                    lastAutoLocationRef.current = label
                  }

                  const canAutoUpdate =
                    !isMapUrlManualRef.current && (!mapUrl || mapUrl === lastAutoMapUrlRef.current)

                  if (canAutoUpdate) {
                    setValue("map_url", url, { shouldDirty: true })
                    lastAutoMapUrlRef.current = url
                  }
                }}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" rows={4} {...register("description")} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="facilities">Équipements (séparés par virgule)</Label>
              <Input id="facilities" {...register("facilities")} placeholder="Ablutions, Parking, Climatisation" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="images">Images (URLs séparées par virgule)</Label>
              <Input id="images" {...register("images")} placeholder="https://..., https://..." />
            </div>

            <div className="space-y-2">
              <Label htmlFor="map_url">Lien du lieu (Maps)</Label>
              <Input
                id="map_url"
                {...register("map_url", {
                  onChange: () => {
                    isMapUrlManualRef.current = true
                  },
                })}
                placeholder="https://www.google.com/maps?... ou https://www.openstreetmap.org/..."
              />
            </div>

            <div className="flex items-center gap-2">
              <input id="is_active" type="checkbox" className="h-4 w-4" {...register("is_active")} />
              <Label htmlFor="is_active">Actif</Label>
            </div>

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
                  "Enregistrer"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!deletingItem}
        onOpenChange={(open) => {
          if (!open) setDeletingItem(null)
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Supprimer</DialogTitle>
          </DialogHeader>
          <div className="text-sm text-gray-600">Supprimer définitivement cet espace ?</div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeletingItem(null)}>
              Annuler
            </Button>
            <Button type="button" onClick={onDelete} className="bg-ajemiua-primary hover:bg-ajemiua-accent">
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  )
}
