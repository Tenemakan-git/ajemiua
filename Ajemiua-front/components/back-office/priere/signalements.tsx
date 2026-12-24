"use client"

import { api, type SignalementEspace } from "@/lib/api"
import { useState } from "react"
import { Check, ChevronDown, MapPinPlus, Trash2 } from "lucide-react"
import { Bouton, BoutonIcone } from "@/components/back-office/ui"
import { useChargement } from "@/hooks/use-chargement"
import { usePermissions } from "@/hooks/use-permissions"
import { useToast } from "@/hooks/use-toast"
import { dateCourte } from "@/lib/dates"
import { cn } from "@/lib/utils"

/** Bandeau des lieux signalés depuis le site (« Signaler un espace »), à vérifier avant de les publier. */
export function SignalementsEspaces() {
  const { can } = usePermissions()
  const { toast } = useToast()
  const lecture = can("prayer_spaces:create")
  const { donnees, recharger } = useChargement<SignalementEspace[]>(
    () => (lecture ? api.signalements.lister() : Promise.resolve([])),
    [],
    [lecture],
  )
  const [ouvert, setOuvert] = useState(false)
  const [enCours, setEnCours] = useState<number | null>(null)
  const nouveaux = donnees.filter((s) => s.statut === "nouveau")
  if (!lecture || !nouveaux.length) return null

  const agir = async (s: SignalementEspace, action: () => Promise<unknown>, succes: string) => {
    setEnCours(s.id)
    try {
      await action()
      toast({ title: succes })
      recharger()
    } catch (e) {
      toast({ title: "Erreur", description: e instanceof Error ? e.message : "Une erreur est survenue.", variant: "destructive" })
    } finally {
      setEnCours(null)
    }
  }

  return (
    <section aria-label="Signalements reçus" className="rounded-[18px] bg-[#F7EEDC] text-[#5E4012]">
      <button
        type="button"
        onClick={() => setOuvert((o) => !o)}
        aria-expanded={ouvert}
        className="flex w-full items-center gap-3 px-5 py-4 text-left text-sm leading-normal"
      >
        <MapPinPlus className="size-[18px] flex-none" strokeWidth={1.9} aria-hidden="true" />
        <span className="flex-1">
          <b>
            {nouveaux.length} signalement{nouveaux.length > 1 ? "s" : ""} reçu{nouveaux.length > 1 ? "s" : ""} depuis le site
          </b>{" "}
          : à vérifier avant de les publier.
        </span>
        <ChevronDown className={cn("size-[18px] flex-none transition-transform", ouvert && "rotate-180")} aria-hidden="true" />
      </button>
      {ouvert && (
        <ul className="flex flex-col gap-2 px-3 pb-3 sm:px-4 sm:pb-4">
          {nouveaux.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white px-4 py-3 text-encre">
              <span className="flex min-w-0 flex-[1_1_260px] flex-col gap-0.5">
                <b className="text-[15px]">{s.nom}</b>
                <span className="text-[13px] text-gris">
                  {[s.campus, s.lieu, `reçu le ${dateCourte(s.created_at)}`].filter(Boolean).join(" · ")}
                </span>
                {s.details && <span className="text-[13px] text-texte">{s.details}</span>}
                {s.contact && <span className="text-[13px] text-texte">Contact : {s.contact}</span>}
              </span>
              <span className="flex flex-none items-center gap-2">
                <Bouton
                  variante="discret"
                  taille="sm"
                  disabled={enCours === s.id}
                  onClick={() => agir(s, () => api.signalements.marquer(s.id, "traite"), "Signalement traité")}
                >
                  <Check className="size-4" aria-hidden="true" />
                  Traité
                </Bouton>
                {can("prayer_spaces:delete") && (
                  <BoutonIcone
                    icone={Trash2}
                    danger
                    label={`Supprimer le signalement « ${s.nom} »`}
                    disabled={enCours === s.id}
                    onClick={() => agir(s, () => api.signalements.supprimer(s.id), "Signalement supprimé")}
                  />
                )}
              </span>
            </li>
          ))}
          <li className="px-2 pt-1 text-[13px]">Pour publier un lieu, ajoute-le dans « Espaces de prière », puis marque le signalement comme traité.</li>
        </ul>
      )}
    </section>
  )
}
