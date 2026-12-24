"use client"

import { Check, Clock, MapPin, Mic, Users } from "lucide-react"
import { BlocDate, Photo } from "@/components/site/elements"
import {
  debutEvenement,
  horaireEvenement,
  inscriptionImpossible,
  LIBELLE_INSCRIPTION_IMPOSSIBLE,
  ouvertureInscriptions,
  placesRestantes,
} from "@/lib/evenements"
import { cn } from "@/lib/utils"
import type { Evenement } from "@/types"
import { imageEvenement } from "./outils"

/** Carte de l'agenda. Toute la carte ouvre le détail ; le bouton d'inscription a sa propre action. */
export function CarteEvenement({
  evenement: e,
  passe,
  inscrit,
  onOuvrir,
  onInscrire,
}: {
  evenement: Evenement
  passe: boolean
  inscrit: boolean
  onOuvrir: () => void
  onInscrire: () => void
}) {
  const image = imageEvenement(e)
  const inscrits = e.inscriptions_count ?? 0
  const impossible = inscriptionImpossible(e)
  const restantes = placesRestantes(e)
  return (
    <article
      id={`evt-${e.id}`}
      className="group relative flex min-w-0 scroll-mt-28 flex-[1_1_min(100%,360px)] flex-col overflow-hidden rounded-3xl border border-trait bg-white transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-carte"
    >
      <div className="relative h-[230px] bg-brume">
        {image ? (
          <Photo src={image} alt="" sizes="(min-width: 1024px) 420px, 100vw" className={cn(passe && "grayscale-[.3]")} />
        ) : (
          <div aria-hidden="true" className="fond-motif size-full" />
        )}
        <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0)_55%,rgba(0,0,0,.35)_100%)]" />
        <BlocDate date={debutEvenement(e)} className="absolute -bottom-[26px] left-[18px] w-16" />
      </div>
      <div className="flex flex-1 flex-col gap-2.5 px-6 pb-6 pt-[38px]">
        {e.type && <span className="text-xs font-bold uppercase tracking-[.08em] text-[#0A6FA3]">{e.type}</span>}
        <h3 className="font-serif text-2xl font-medium leading-[1.2] text-encre">
          <button
            type="button"
            onClick={onOuvrir}
            className="text-left after:absolute after:inset-0 after:content-[''] group-hover:text-vert focus-visible:outline-none [&:focus-visible]:underline"
          >
            {e.titre}
          </button>
        </h3>
        <div className="flex flex-col gap-1.5 text-sm text-gris">
          {horaireEvenement(e) && (
            <span className="inline-flex items-center gap-2">
              <Clock className="size-4 flex-none" aria-hidden="true" />
              {horaireEvenement(e)}
            </span>
          )}
          {e.lieu_nom && (
            <span className="inline-flex items-center gap-2">
              <MapPin className="size-4 flex-none" aria-hidden="true" />
              {e.lieu_nom}
            </span>
          )}
          {e.intervenant && (
            <span className="inline-flex items-center gap-2">
              <Mic className="size-4 flex-none" aria-hidden="true" />
              {e.intervenant}
            </span>
          )}
        </div>
        <div className="mt-auto flex min-h-[61px] items-center justify-between gap-2.5 border-t border-trait pt-4">
          <span className="inline-flex items-center gap-2 text-sm text-gris">
            <Users className="size-4" aria-hidden="true" />
            {!passe && impossible === "bientot" && ouvertureInscriptions(e)
              ? ouvertureInscriptions(e)
              : !passe && impossible === "libre"
              ? "Sans inscription"
              : !passe && restantes
              ? restantes
              : inscrits > 0
                ? `${inscrits} inscrit${inscrits > 1 ? "s" : ""}`
                : passe
                  ? "Terminé"
                  : "Inscriptions ouvertes"}
          </span>
          {passe ? (
            <span className="text-sm font-bold text-vert">Voir le détail</span>
          ) : inscrit ? (
            <span className="inline-flex min-h-11 items-center gap-2 rounded-full bg-bleu-pale px-[18px] text-sm font-bold text-surtitre">
              <Check className="size-4" aria-hidden="true" />
              Inscrit
            </span>
          ) : impossible ? (
            <span
              className={cn(
                "inline-flex min-h-11 items-center rounded-full px-[18px] text-sm font-bold",
                impossible === "libre" ? "bg-[#E2F3EA] text-[#0B5E3B]" : impossible === "bientot" ? "bg-bleu-pale text-surtitre" : "bg-brume text-gris",
              )}
            >
              {LIBELLE_INSCRIPTION_IMPOSSIBLE[impossible]}
            </span>
          ) : (
            <button
              type="button"
              onClick={onInscrire}
              className="relative z-10 inline-flex min-h-11 items-center rounded-full bg-vert px-[18px] text-sm font-bold text-white transition-colors hover:bg-ajemiua-accent"
            >
              S’inscrire
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
