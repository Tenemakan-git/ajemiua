"use client"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { useAuth } from "@/contexts/AuthContext"
import { DataService } from "@/lib/api/data"
import type { PrayerTimeConfig } from "@/types"
import { useEffect, useMemo, useState } from "react"
import { Plus, Trash2, Loader2 } from "lucide-react"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useForm } from "react-hook-form"
import { useToast } from "@/hooks/use-toast"
import { usePermissions } from "@/hooks/use-permissions"

type PrayerTimeFormData = {
  city: string
  country: string
  timezone: string
  effective_date: string
  fajr: string
  dhuhr: string
  asr: string
  maghrib: string
  isha: string
  is_active: boolean
}

export default function DashboardPrayerTimesPage() {
  const { user } = useAuth()
  const isAdmin = user?.is_admin ?? false
  const { toast } = useToast()

  const permissions = usePermissions()
  const canRead = isAdmin || (!permissions.isLoading && permissions.can("prayer_times:read"))
  const canCreate = isAdmin || (!permissions.isLoading && permissions.can("prayer_times:create"))
  const canUpdate = isAdmin || (!permissions.isLoading && permissions.can("prayer_times:update"))
  const canDelete = isAdmin || (!permissions.isLoading && permissions.can("prayer_times:delete"))

  const [items, setItems] = useState<PrayerTimeConfig[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editingItem, setEditingItem] = useState<PrayerTimeConfig | null>(null)
  const [deletingItem, setDeletingItem] = useState<PrayerTimeConfig | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PrayerTimeFormData>({
    defaultValues: {
      city: "Abidjan",
      country: "Côte d'Ivoire",
      timezone: "Africa/Abidjan",
      is_active: true,
    },
  })

  const fetchItems = async () => {
    try {
      setIsLoading(true)
      const data = await DataService.getPrayerTimeConfigs()
      setItems(data)
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors du chargement des horaires",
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
      const da = a.effective_date ? new Date(a.effective_date).getTime() : 0
      const db = b.effective_date ? new Date(b.effective_date).getTime() : 0
      if (da !== db) return db - da
      return (b.id || 0) as number - ((a.id || 0) as number)
    })
  }, [items])

  const openCreate = () => {
    setEditingItem(null)
    reset({
      city: "Abidjan",
      country: "Côte d'Ivoire",
      timezone: "Africa/Abidjan",
      effective_date: new Date().toISOString().slice(0, 10),
      fajr: "05:30",
      dhuhr: "12:15",
      asr: "15:45",
      maghrib: "18:20",
      isha: "19:35",
      is_active: true,
    })
    setIsDialogOpen(true)
  }

  const openEdit = (it: PrayerTimeConfig) => {
    if (!canUpdate) return
    setEditingItem(it)
    reset({
      city: it.city,
      country: it.country,
      timezone: it.timezone,
      effective_date: it.effective_date,
      fajr: it.fajr,
      dhuhr: it.dhuhr,
      asr: it.asr,
      maghrib: it.maghrib,
      isha: it.isha,
      is_active: Boolean(it.is_active),
    })
    setIsDialogOpen(true)
  }

  const onSubmit = async (data: PrayerTimeFormData) => {
    try {
      setIsSubmitting(true)
      const payload = { ...data, is_active: Boolean(data.is_active) }
      if (editingItem) {
        await DataService.updatePrayerTimeConfig(editingItem.id, payload)
        toast({ title: "Succès", description: "Horaires modifiés" })
      } else {
        await DataService.createPrayerTimeConfig(payload)
        toast({ title: "Succès", description: "Horaires créés" })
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
      await DataService.deletePrayerTimeConfig(deletingItem.id)
      toast({ title: "Supprimé", description: "Configuration supprimée" })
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
            <h1 className="text-2xl md:text-3xl font-bold text-ajemiua-primary">Horaires des prières</h1>
            <p className="text-ajemiua-muted-foreground text-sm md:text-base">Gère l'horaire courant affiché sur la page publique.</p>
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
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-6 text-gray-700">Aucune configuration pour le moment.</div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="bg-ajemiua-muted border-b border-gray-200">
                <tr>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Date</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Ville</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Fajr</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Dhuhr</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Asr</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Maghrib</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Isha</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Active</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {sortedItems.map((it) => (
                  <tr key={it.id} className="hover:bg-gray-50">
                    <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-700 whitespace-nowrap">{it.effective_date}</td>
                    <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-700">{it.city}, {it.country}</td>
                    <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-700">{it.fajr}</td>
                    <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-700">{it.dhuhr}</td>
                    <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-700">{it.asr}</td>
                    <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-700">{it.maghrib}</td>
                    <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-700">{it.isha}</td>
                    <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-700">{it.is_active ? "oui" : "non"}</td>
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
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingItem ? "Modifier" : "Ajouter"}</DialogTitle>
          </DialogHeader>

          <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="effective_date">Date *</Label>
                <Input id="effective_date" type="date" {...register("effective_date", { required: "Date requise" })} />
                {errors.effective_date ? <div className="text-xs text-amber-700">{errors.effective_date.message}</div> : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="timezone">Timezone *</Label>
                <Input id="timezone" {...register("timezone", { required: "Timezone requise" })} />
                {errors.timezone ? <div className="text-xs text-amber-700">{errors.timezone.message}</div> : null}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="city">Ville *</Label>
                <Input id="city" {...register("city", { required: "Ville requise" })} />
                {errors.city ? <div className="text-xs text-amber-700">{errors.city.message}</div> : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="country">Pays *</Label>
                <Input id="country" {...register("country", { required: "Pays requis" })} />
                {errors.country ? <div className="text-xs text-amber-700">{errors.country.message}</div> : null}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fajr">Fajr *</Label>
                <Input id="fajr" placeholder="05:30" {...register("fajr", { required: "Requis" })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dhuhr">Dhuhr *</Label>
                <Input id="dhuhr" placeholder="12:15" {...register("dhuhr", { required: "Requis" })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="asr">Asr *</Label>
                <Input id="asr" placeholder="15:45" {...register("asr", { required: "Requis" })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="maghrib">Maghrib *</Label>
                <Input id="maghrib" placeholder="18:20" {...register("maghrib", { required: "Requis" })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="isha">Isha *</Label>
                <Input id="isha" placeholder="19:35" {...register("isha", { required: "Requis" })} />
              </div>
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
          <div className="text-sm text-gray-600">Supprimer définitivement cette configuration ?</div>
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
