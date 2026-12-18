"use client"

import { useState } from "react"
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react"
import { FormulaireEspace } from "@/components/back-office/priere/formulaire-espace"
import { Bouton, BoutonIcone, Carte, Etiquette, MessageErreur, Squelette, TitreCarte } from "@/components/back-office/ui"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useChargement } from "@/hooks/use-chargement"
import { usePermissions } from "@/hooks/use-permissions"
import { useToast } from "@/hooks/use-toast"
import { DataService } from "@/lib/api/data"
import { PriereService, type EspacePriere } from "@/lib/api/priere"

function LigneEspace({
  espace,
  onModifier,
  onSupprimer,
}: {
  espace: EspacePriere
  onModifier?: () => void
  onSupprimer?: () => void
}) {
  const vignette = espace.images?.[0]
  const details = [espace.campus, espace.location, espace.capacity ? `${espace.capacity} places` : null].filter(Boolean)
  return (
    <li className="flex items-center gap-3.5 rounded-2xl border border-trait p-3">
      {vignette ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={vignette} alt="" className="size-[64px] flex-none rounded-xl object-cover" />
      ) : (
        <span className="inline-flex size-[64px] flex-none items-center justify-center rounded-xl bg-brume text-vert">
          <MapPin className="size-6" strokeWidth={1.8} aria-hidden="true" />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <b className="text-[15px] leading-snug text-encre">{espace.name}</b>
          {espace.is_active === false && <Etiquette ton="gris">Masqué</Etiquette>}
        </span>
        <span className="text-[13px] leading-snug text-gris">{details.join(" · ")}</span>
      </span>
      {(onModifier || onSupprimer) && (
        <span className="flex flex-none flex-col gap-1.5 sm:flex-row">
          {onModifier && <BoutonIcone icone={Pencil} label={`Modifier « ${espace.name} »`} onClick={onModifier} />}
          {onSupprimer && <BoutonIcone icone={Trash2} danger label={`Supprimer « ${espace.name} »`} onClick={onSupprimer} />}
        </span>
      )}
    </li>
  )
}

/** Carte « Espaces de prière » : liste des lieux et panneau d'édition */
export function CarteEspaces() {
  const { can } = usePermissions()
  const { toast } = useToast()
  const peutCreer = can("prayer_spaces:create")
  const peutModifier = can("prayer_spaces:update")
  const peutSupprimer = can("prayer_spaces:delete")

  const { donnees: espaces, chargement, erreur, recharger } = useChargement<EspacePriere[]>(
    () => PriereService.listerEspaces(),
    [],
  )
  const [panneau, setPanneau] = useState(false)
  const [enCours, setEnCours] = useState<EspacePriere | null>(null)
  const [aSupprimer, setASupprimer] = useState<EspacePriere | null>(null)
  const [suppression, setSuppression] = useState(false)

  const ouvrir = (espace: EspacePriere | null) => {
    setEnCours(espace)
    setPanneau(true)
  }

  async function supprimer() {
    if (!aSupprimer) return
    setSuppression(true)
    try {
      await DataService.deletePrayerSpace(aSupprimer.id)
      toast({ title: "Espace supprimé" })
      setASupprimer(null)
      await recharger()
    } catch (e) {
      toast({ title: "Suppression impossible", description: (e as Error).message, variant: "destructive" })
    } finally {
      setSuppression(false)
    }
  }

  return (
    <Carte className="flex flex-[1_1_340px] flex-col gap-3.5 p-5 sm:p-6">
      <TitreCarte
        titre="Espaces de prière"
        className="items-center"
        action={
          !chargement &&
          !erreur && (
            <Etiquette ton="gris">
              {espaces.length} lieu{espaces.length > 1 ? "x" : ""}
            </Etiquette>
          )
        }
      />

      {erreur ? (
        <MessageErreur onReessayer={recharger}>{erreur}</MessageErreur>
      ) : chargement ? (
        <Squelette lignes={3} />
      ) : espaces.length === 0 ? (
        <p className="py-4 text-sm text-gris">Aucun espace de prière enregistré.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {espaces.map((e) => (
            <LigneEspace
              key={String(e.id)}
              espace={e}
              onModifier={peutModifier ? () => ouvrir(e) : undefined}
              onSupprimer={peutSupprimer ? () => setASupprimer(e) : undefined}
            />
          ))}
        </ul>
      )}

      {peutCreer && (
        <Bouton variante="discret" taille="sm" onClick={() => ouvrir(null)}>
          <Plus className="size-[17px]" strokeWidth={2} aria-hidden="true" />
          Ajouter un espace
        </Bouton>
      )}

      <FormulaireEspace ouvert={panneau} onOuvertChange={setPanneau} espace={enCours} onEnregistre={recharger} />

      <ConfirmDialog
        open={!!aSupprimer}
        onOpenChange={(o) => !o && setASupprimer(null)}
        title="Supprimer cet espace ?"
        description={aSupprimer ? `« ${aSupprimer.name} » sera définitivement retiré du site.` : undefined}
        confirmText="Supprimer"
        confirmClassName="bg-[#9A2D1F] text-white hover:bg-[#7A2418]"
        isLoading={suppression}
        onConfirm={supprimer}
      />
    </Carte>
  )
}
