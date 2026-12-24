"use client"

/**
 * Comportements partagés des écrans de contenu du bureau :
 * appel à l'API avec message de retour, suppression confirmée, ouverture du formulaire via `?nouveau=1`.
 */
import { Suspense, useCallback, useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useToast } from "@/hooks/use-toast"

export type Resultat<R> = { ok: true; valeur: R } | { ok: false }

/** Lance une action de l'API, affiche un message de réussite ou l'erreur renvoyée */
export function useActionContenu() {
  const { toast } = useToast()
  const [enCours, setEnCours] = useState(false)

  const executer = useCallback(
    async <R,>(action: () => Promise<R>, succes?: string): Promise<Resultat<R>> => {
      setEnCours(true)
      try {
        const valeur = await action()
        if (succes) toast({ title: succes })
        return { ok: true, valeur }
      } catch (e) {
        toast({
          title: "Erreur",
          description: e instanceof Error ? e.message : "Une erreur est survenue.",
          variant: "destructive",
        })
        return { ok: false }
      } finally {
        setEnCours(false)
      }
    },
    [toast],
  )

  return { enCours, executer }
}

/** Suppression après confirmation, d'un ou de plusieurs éléments */
export function useSuppression<T>({
  supprimer,
  succes,
  apres,
}: {
  supprimer: (cibles: T[]) => Promise<unknown>
  succes: (nombre: number) => string
  apres?: (cibles: T[]) => void
}) {
  const [cibles, setCibles] = useState<T[]>([])
  const { enCours, executer } = useActionContenu()

  const confirmer = async () => {
    const liste = cibles
    const { ok } = await executer(() => supprimer(liste), succes(liste.length))
    if (ok) {
      setCibles([])
      apres?.(liste)
    }
  }

  return {
    cibles,
    demander: (c: T | T[]) => setCibles(Array.isArray(c) ? c : [c]),
    proprietes: {
      ouvert: cibles.length > 0,
      onAnnuler: () => setCibles([]),
      onConfirmer: confirmer,
      enCours,
    },
  }
}

/** Fenêtre de confirmation avant une suppression définitive */
export function ConfirmationSuppression({
  ouvert,
  onAnnuler,
  onConfirmer,
  enCours,
  titre,
  description = "Cette suppression est définitive.",
}: {
  ouvert: boolean
  onAnnuler: () => void
  onConfirmer: () => void
  enCours: boolean
  titre: string
  description?: string
}) {
  return (
    <ConfirmDialog
      open={ouvert}
      onOpenChange={(o) => {
        if (!o && !enCours) onAnnuler()
      }}
      title={titre}
      description={description}
      cancelText="Annuler"
      confirmText="Supprimer"
      isLoading={enCours}
      onConfirm={onConfirmer}
      contentClassName="rounded-[22px]"
      confirmClassName="rounded-full bg-[#9A2D1F] font-bold text-white hover:bg-[#7A2418]"
    />
  )
}

function LecteurParametre({ parametre, onDeclencher }: { parametre: string; onDeclencher: () => void }) {
  const valeur = useSearchParams().get(parametre)
  const fait = useRef(false)
  useEffect(() => {
    if (valeur === "1" && !fait.current) {
      fait.current = true
      onDeclencher()
    }
  }, [valeur, onDeclencher])
  return null
}

/** Appelle `onDeclencher` une fois si l'adresse contient `?nouveau=1` (liens des actions rapides) */
export function DeclencheurNouveau({
  parametre = "nouveau",
  onDeclencher,
}: {
  parametre?: string
  onDeclencher: () => void
}) {
  return (
    <Suspense fallback={null}>
      <LecteurParametre parametre={parametre} onDeclencher={onDeclencher} />
    </Suspense>
  )
}
