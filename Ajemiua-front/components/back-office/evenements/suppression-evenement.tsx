"use client"

import { useState } from "react"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useToast } from "@/hooks/use-toast"
import { DataService } from "@/lib/api/data"
import type { Evenement } from "@/types"

/** Confirmation puis suppression d'un événement (avec ses supports et ses inscriptions) */
export function SuppressionEvenement({
  evenement,
  onFermer,
  onSupprime,
}: {
  evenement: Evenement | null
  onFermer: () => void
  onSupprime: (e: Evenement) => void
}) {
  const { toast } = useToast()
  const [envoi, setEnvoi] = useState(false)

  const supprimer = async () => {
    if (!evenement) return
    setEnvoi(true)
    try {
      await DataService.deleteEvenement(evenement.id)
      toast({ title: "Événement supprimé", description: evenement.titre })
      onSupprime(evenement)
      onFermer()
    } catch (e) {
      toast({
        title: "Erreur",
        description: e instanceof Error ? e.message : "Suppression impossible",
        variant: "destructive",
      })
    } finally {
      setEnvoi(false)
    }
  }

  const n = evenement?.inscriptions_count ?? 0
  return (
    <ConfirmDialog
      open={!!evenement}
      onOpenChange={(o) => !o && onFermer()}
      title="Supprimer cet événement ?"
      description={
        evenement
          ? `« ${evenement.titre} » sera supprimé avec ses supports${n ? ` et ses ${n} inscription${n > 1 ? "s" : ""}` : ""}. Cette action est irréversible.`
          : undefined
      }
      confirmText="Supprimer"
      confirmVariant="destructive"
      isLoading={envoi}
      onConfirm={supprimer}
    />
  )
}
