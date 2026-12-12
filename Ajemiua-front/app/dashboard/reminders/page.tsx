"use client"

import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { useState, useEffect } from "react"
import { Plus, Edit2, Trash2, Loader2 } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { useForm } from "react-hook-form"
import { DataService } from "@/lib/api/data"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/contexts/AuthContext"
import { usePermissions } from "@/hooks/use-permissions"
import type { RappelIslamique } from "@/types"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"

interface RappelFormData {
  contenu_arabe?: string
  traduction?: string
  type: string
  rapporter_par?: string
  source?: string
}

export default function RemindersPage() {
  const { user } = useAuth()
  const isAdmin = user?.is_admin ?? false
  const permissions = usePermissions()
  const canRead = isAdmin || (!permissions.isLoading && permissions.can("reminders:read"))
  const canCreate = isAdmin || (!permissions.isLoading && permissions.can("reminders:create"))
  const canUpdate = isAdmin || (!permissions.isLoading && permissions.can("reminders:update"))
  const canDelete = isAdmin || (!permissions.isLoading && permissions.can("reminders:delete"))

  const [reminders, setReminders] = useState<RappelIslamique[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editingReminder, setEditingReminder] = useState<RappelIslamique | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<RappelIslamique | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const { toast } = useToast()
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<RappelFormData>()
  const selectedType = watch('type')
  const truncateText = (value: string | undefined, max = 50) => {
    const v = value || ''
    return v.length > max ? `${v.substring(0, max)}...` : v
  }
  const formatDate = (value?: string) => {
    if (!value) return '-'
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return '-'
    return d.toLocaleDateString('fr-FR')
  }
  const sortedReminders = [...reminders].sort((a, b) => {
    const aTime = a.created_at ? new Date(a.created_at).getTime() : 0
    const bTime = b.created_at ? new Date(b.created_at).getTime() : 0
    if (aTime !== bTime) return bTime - aTime
    return b.id - a.id
  })
  
  useEffect(() => {
    if (permissions.isLoading) return
    if (!canRead) {
      setIsLoading(false)
      return
    }
    fetchReminders()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permissions.isLoading, canRead])

  useEffect(() => {
    // no-op
  }, [])

  const fetchReminders = async () => {
    try {
      setIsLoading(true)
      const data = await DataService.getRappelsIslamiques()
      setReminders(data)
    } catch (error: any) {
      toast({
        title: "Erreur",
        description: error.message || "Erreur lors du chargement des rappels",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const onSubmit = async (data: RappelFormData) => {
    if (!editingReminder && !canCreate) return
    if (editingReminder && !canUpdate) return
    try {
      setIsSubmitting(true)
      const formData = new FormData()
      formData.append("contenu_arabe", data.contenu_arabe || '')
      formData.append('traduction', data.traduction || '')
      formData.append("type", data.type)
      formData.append('rapporter_par', data.type === 'Hadith' ? (data.rapporter_par || '') : '')
      formData.append('source', data.type === 'Verset Coranique' ? (data.source || '') : '')

      if (editingReminder) {
        await DataService.updateRappelIslamique(editingReminder.id, formData)
      } else {
        await DataService.createRappelIslamique(formData)
      }
      toast({
        title: "Succès",
        description: editingReminder ? "Rappel modifié avec succès" : "Rappel créé avec succès",
      })
      setIsDialogOpen(false)
      setEditingReminder(null)
      reset()
      fetchReminders()
    } catch (error: any) {
      toast({
        title: "Erreur",
        description:
          error.message ||
          (editingReminder ? "Erreur lors de la modification du rappel" : "Erreur lors de la création du rappel"),
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const openCreateDialog = () => {
    if (!canCreate) return
    setEditingReminder(null)
    reset()
    setIsDialogOpen(true)
  }

  const openEditDialog = (reminder: RappelIslamique) => {
    if (!canUpdate) return
    setEditingReminder(reminder)
    setValue('type', reminder.type)
    setValue('contenu_arabe', reminder.contenu_arabe || '')
    setValue('traduction', reminder.traduction || '')
    setValue('rapporter_par', reminder.rapporter_par || '')
    setValue('source', reminder.source || '')
    setIsDialogOpen(true)
  }

  const handleDelete = async (reminder: RappelIslamique) => {
    if (!canDelete) return
    setDeleteTarget(reminder)
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return

    try {
      setIsDeleting(true)
      await DataService.deleteRappelIslamique(deleteTarget.id)
      toast({
        title: 'Succès',
        description: 'Rappel supprimé avec succès',
      })
      setDeleteTarget(null)
      fetchReminders()
    } catch (error: any) {
      toast({
        title: 'Erreur',
        description: error.message || 'Erreur lors de la suppression du rappel',
        variant: 'destructive',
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
            <h1 className="text-2xl md:text-3xl font-bold text-ajemiua-primary">Rappels</h1>
            <p className="text-ajemiua-muted-foreground text-sm md:text-base">
              {isAdmin ? "Gérez les rappels islamiques" : "Consultez les rappels islamiques"}
            </p>
          </div>
          {canCreate && (
            <Button
              onClick={openCreateDialog}
              className="bg-ajemiua-primary text-ajemiua-primary-foreground hover:bg-ajemiua-accent"
            >
              <Plus className="w-5 h-5" />
              <span className="hidden sm:inline">Ajouter un rappel</span>
              <span className="sm:hidden">Ajouter</span>
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-ajemiua-primary" />
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto overflow-y-auto max-h-[70vh]">
            <table className="w-full min-w-[900px] table-auto">
              <thead className="bg-ajemiua-muted border-b border-gray-200 sticky top-0 z-10">
                <tr>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary whitespace-nowrap">Type</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Contenu Arabe</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Traduction</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary">Référence</th>
                  <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary whitespace-nowrap">Date</th>
                  {(canUpdate || canDelete) && (
                    <th className="px-4 md:px-6 py-3 text-left text-xs md:text-sm font-semibold text-ajemiua-primary whitespace-nowrap">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {sortedReminders.length === 0 ? (
                  <tr>
                    <td colSpan={(canUpdate || canDelete) ? 6 : 5} className="px-4 md:px-6 py-8 text-center text-gray-500">
                      Aucun rappel trouvé
                    </td>
                  </tr>
                ) : (
                  sortedReminders.map((reminder, idx) => (
                    <tr key={reminder.id} className={idx % 2 === 0 ? "bg-white hover:bg-gray-50" : "bg-gray-50/60 hover:bg-gray-100/60"}>
                      
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm align-middle">
                        <span className="inline-flex items-center rounded-full border border-ajemiua-muted bg-ajemiua-muted px-2 py-0.5 text-xs font-medium text-ajemiua-primary">
                          {reminder.type}
                        </span>
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-900 text-left align-middle" dir="rtl">
                        <span className="block truncate" title={reminder.contenu_arabe || ''}>
                        {truncateText(reminder.contenu_arabe, 90) || '-'}
                        </span>
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600 align-middle">
                        <span className="block truncate" title={reminder.traduction || ''}>
                        {truncateText(reminder.traduction, 110) || '-'}
                        </span>
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600 align-middle">
                        {(() => {
                          const ref = reminder.type === 'Hadith'
                            ? (reminder.rapporter_par || '-')
                            : reminder.type === 'Verset Coranique'
                              ? (reminder.source || '-')
                              : '-'
                          return (
                            <span className="block truncate" title={ref === '-' ? '' : ref}>
                              {ref}
                            </span>
                          )
                        })()}
                      </td>
                      <td className="px-4 md:px-6 py-4 text-xs md:text-sm text-gray-600 whitespace-nowrap align-middle">
                        {formatDate(reminder.created_at)}
                      </td>
                      {(canUpdate || canDelete) && (
                        <td className="px-4 md:px-6 py-4 text-xs md:text-sm align-middle">
                          <div className="flex items-center gap-3">
                            {canUpdate && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => openEditDialog(reminder)}
                                disabled={!canUpdate}
                              >
                                <Edit2 className="w-4 h-4" />
                                Modifier
                              </Button>
                            )}
                            {canDelete && (
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={() => handleDelete(reminder)}
                                disabled={!canDelete}
                              >
                                Supprimer
                              </Button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            </div>
          </div>
        )}

        {(canCreate || canUpdate) && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingReminder ? 'Modifier un rappel islamique' : 'Ajouter un rappel islamique'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

              <div className="space-y-2">
                <Label htmlFor="type">Type *</Label>
                <select
                  id="type"
                  {...register("type", { required: "Le type est requis" })}
                  className="border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                  defaultValue=""
                >
                  <option value="" disabled>
                    Sélectionner un type
                  </option>
                  <option value="Hadith">Hadith</option>
                  <option value="Verset Coranique">Verset Coranique</option>
                  <option value="Doua">Doua</option>
                </select>
                {errors.type && <p className="text-sm text-amber-700">{errors.type.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="contenu_arabe">Contenu Arabe *</Label>
                <Input
                  id="contenu_arabe"
                  {...register("contenu_arabe", { required: "Le contenu arabe est requis" })}
                  placeholder="Contenu Arabe"
                />
                {errors.contenu_arabe && (
                  <p className="text-sm text-amber-700">{errors.contenu_arabe.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="traduction">Traduction ou explication</Label>
                <Textarea
                  id="traduction"
                  {...register("traduction")}
                  placeholder="Traduction ou explication"
                  rows={6}
                />
                {errors.traduction && (
                  <p className="text-sm text-amber-700">{errors.traduction.message as string}</p>
                )}
              </div>


              {selectedType === 'Hadith' && (
                <div className="space-y-2">
                  <Label htmlFor="rapporter_par">Rapporter par *:</Label>
                  <Input
                    id="rapporter_par"
                    {...register('rapporter_par', {
                      validate: (value) =>
                        selectedType !== 'Hadith' || !!value || 'Le rapporteur est requis',
                    })}
                    placeholder="ex: Abu Hurayra (RA)"
                  />
                  {errors.rapporter_par && (
                    <p className="text-sm text-amber-700">
                      {errors.rapporter_par.message as string}
                    </p>
                  )}
                </div>
              )}

              {selectedType === 'Verset Coranique' && (
                <div className="space-y-2">
                  <Label htmlFor="source">Source: *</Label>
                  <Input
                    id="source"
                    {...register('source', {
                      validate: (value) =>
                        selectedType !== 'Verset Coranique' || !!value || 'La source est requise',
                    })}
                    placeholder="ex: Sourate Al-Baqara, 2:255"
                  />
                  {errors.source && (
                    <p className="text-sm text-amber-700">
                      {errors.source.message as string}
                    </p>
                  )}
                </div>
              )}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsDialogOpen(false)
                    setEditingReminder(null)
                    reset()
                  }}
                >
                  Annuler
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {editingReminder ? 'Modification...' : 'Création...'}
                    </>
                  ) : (
                    editingReminder ? 'Modifier' : 'Créer'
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
          description="Voulez-vous vraiment supprimer ce rappel ?"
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
