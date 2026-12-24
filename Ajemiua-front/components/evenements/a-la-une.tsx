"use client"

import Image from "next/image"
import { CalendarDays, CalendarPlus, Check, Clock, MapPin, Mic, Share2 } from "lucide-react"
import { Bandeau } from "@/components/site/bandeau"
import { BlocDate, Bouton, FilAriane } from "@/components/site/elements"
import { useMaintenant } from "@/hooks/use-maintenant"
import { dateLongue } from "@/lib/dates"
import {
  debutEvenement,
  horaireEvenement,
  inscriptionImpossible,
  LIBELLE_INSCRIPTION_IMPOSSIBLE,
  ouvertureInscriptions,
  placesRestantes,
} from "@/lib/evenements"
import { PHOTOS } from "@/lib/site"
import type { Evenement } from "@/types"
import { imageEvenement } from "./outils"

const deux = (n: number) => String(n).padStart(2, "0")

function CompteARebours({ date }: { date: string }) {
  const maintenant = useMaintenant(1000)
  const reste = maintenant ? Math.max(0, new Date(date).getTime() - maintenant.getTime()) : null
  const s = reste === null ? null : Math.floor(reste / 1000)
  const cases: [string, string][] = [
    [s === null ? "--" : deux(Math.floor(s / 86400)), "jours"],
    [s === null ? "--" : deux(Math.floor((s % 86400) / 3600)), "heures"],
    [s === null ? "--" : deux(Math.floor((s % 3600) / 60)), "min"],
    [s === null ? "--" : deux(s % 60), "sec"],
  ]
  return (
    <div role="timer" aria-label="Temps restant avant le début" className="flex max-w-[460px] gap-2.5">
      {cases.map(([valeur, unite]) => (
        <div
          key={unite}
          className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl border border-white/15 bg-white/[.08] px-2 py-3.5"
        >
          <span className="font-serif text-[32px] leading-none tabular-nums sm:text-[40px]">{valeur}</span>
          <span className="text-[11px] uppercase tracking-[.1em] text-menthe-fonce sm:text-xs">{unite}</span>
        </div>
      ))}
    </div>
  )
}

export function ALaUne({
  evenement: e,
  inscrit,
  onInscrire,
  onAgenda,
  onPartager,
}: {
  evenement: Evenement | null
  inscrit: boolean
  onInscrire: (e: Evenement) => void
  onAgenda: (e: Evenement) => void
  onPartager: (e: Evenement) => void
}) {
  if (!e) {
    return (
      <Bandeau photo={PHOTOS.amphiConference} className="flex flex-col gap-5 pb-[150px] pt-11">
        <FilAriane page="Événements" clair />
        <h1 className="font-serif text-[clamp(40px,4.6vw,66px)] font-medium leading-[1.02] tracking-[-.02em]">Événements</h1>
        <p className="max-w-[32em] text-lg leading-[1.6] text-menthe">
          Conférences, cours, journées culturelles et moments de fraternité : tout l’agenda de l’AJEMIUA.
        </p>
      </Bandeau>
    )
  }

  const image = imageEvenement(e)
  const debut = debutEvenement(e)
  const inscrits = e.inscriptions_count ?? 0

  return (
    <Bandeau
      photo={PHOTOS.amphiConference}
      className="flex flex-wrap items-center gap-12 pb-[150px] pt-11 lg:gap-16"
    >
      <div className="flex min-w-0 flex-[1.2_1_min(100%,520px)] flex-col gap-[22px]">
        <FilAriane page="Événements" clair />
        <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
          <span className="inline-flex items-center gap-2 rounded-full bg-bleu-fonce px-3.5 py-2 font-bold">
            <span aria-hidden="true" className="size-2 rounded-full bg-white" />
            À la une
          </span>
          {e.type && <span className="rounded-full border border-white/30 px-3.5 py-2 font-semibold">{e.type}</span>}
        </div>
        <h1 className="font-serif text-[clamp(40px,4.6vw,66px)] font-medium leading-[1.02] tracking-[-.02em]">{e.titre}</h1>
        {e.description && (
          <p className="line-clamp-3 max-w-[32em] text-lg leading-[1.6] text-menthe sm:text-[19px]">{e.description}</p>
        )}
        <div className="flex flex-wrap gap-x-[22px] gap-y-2 text-[15px] text-[#E3EFE8]">
          <span className="inline-flex items-center gap-2">
            <CalendarDays className="size-[18px]" aria-hidden="true" />
            {dateLongue(debut)}
          </span>
          {horaireEvenement(e) && (
            <span className="inline-flex items-center gap-2">
              <Clock className="size-[18px]" aria-hidden="true" />
              {horaireEvenement(e)}
            </span>
          )}
          {e.lieu_nom && (
            <span className="inline-flex items-center gap-2">
              <MapPin className="size-[18px]" aria-hidden="true" />
              {e.lieu_nom}
            </span>
          )}
          {e.intervenant && (
            <span className="inline-flex items-center gap-2">
              <Mic className="size-[18px]" aria-hidden="true" />
              {e.intervenant}
            </span>
          )}
        </div>
        <CompteARebours date={debut} />
        <div className="mt-1 flex flex-wrap items-center gap-3">
          {inscrit ? (
            <span className="inline-flex min-h-[58px] items-center gap-2 rounded-full bg-white/15 px-7 font-bold">
              <Check className="size-[18px]" aria-hidden="true" />
              Vous êtes inscrit
            </span>
          ) : inscriptionImpossible(e) ? (
            <span className="inline-flex min-h-[58px] items-center rounded-full bg-white/15 px-7 font-bold">
              {LIBELLE_INSCRIPTION_IMPOSSIBLE[inscriptionImpossible(e)!]}
            </span>
          ) : (
            <Bouton variante="blanc" taille="lg" className="min-h-[58px] px-[34px]" onClick={() => onInscrire(e)}>
              S’inscrire
            </Bouton>
          )}
          {inscriptionImpossible(e) === "bientot" && ouvertureInscriptions(e) && (
            <span className="text-sm font-semibold text-menthe">{ouvertureInscriptions(e)}</span>
          )}
          {placesRestantes(e) && <span className="text-sm font-semibold text-menthe">{placesRestantes(e)}</span>}
          <Bouton variante="contourClair" className="min-h-[58px] px-6" onClick={() => onAgenda(e)}>
            <CalendarPlus className="size-[18px]" aria-hidden="true" />
            Ajouter à l’agenda
          </Bouton>
          <Bouton
            variante="contourClair"
            aria-label="Partager l’événement"
            className="size-[58px] px-0"
            onClick={() => onPartager(e)}
          >
            <Share2 className="size-[18px]" aria-hidden="true" />
          </Bouton>
        </div>
        {inscrits > 0 && (
          <p className="text-sm text-menthe">
            <strong className="text-white">
              {inscrits} inscrit{inscrits > 1 ? "s" : ""}
            </strong>{" "}
            pour le moment
          </p>
        )}
      </div>

      {image && (
        <div className="relative flex min-w-0 flex-[1_1_min(100%,380px)] justify-center">
          <span
            aria-hidden="true"
            className="absolute top-[6%] h-[92%] w-[86%] max-w-[260px] sm:max-w-[380px] rotate-6 rounded-3xl bg-bleu-fonce"
          />
          <div className="relative aspect-[4/5] w-full max-w-[300px] sm:max-w-[420px] -rotate-2 overflow-hidden rounded-[22px] shadow-[0_40px_80px_rgba(0,0,0,.45)]">
            <Image src={image} alt={`Affiche : ${e.titre}`} fill priority sizes="420px" className="object-cover" />
          </div>
          <div className="absolute bottom-[34px] left-0 flex items-center gap-3 rounded-[18px] bg-white py-3 pl-3 pr-[18px] text-encre shadow-[0_20px_44px_rgba(0,0,0,.3)] sm:left-[2%]">
            <BlocDate date={debut} />
            <span className="flex flex-col gap-0.5">
              <span className="text-xs font-bold uppercase tracking-[.06em] text-surtitre">
                {e.intervenant ? "Intervenant" : e.type || "Événement"}
              </span>
              <span className="max-w-[14em] truncate text-[15px] font-bold">{e.intervenant || e.lieu_nom || horaireEvenement(e)}</span>
            </span>
          </div>
        </div>
      )}
    </Bandeau>
  )
}
