"use client"

import { ImageIcon } from "lucide-react"
import { heure } from "@/lib/dates"
import { Carte, MiniDate } from "../ui"

/**
 * Aperçu de la carte de l'événement telle qu'elle apparaîtra sur le site, mis à jour pendant la saisie.
 * `debut` est la valeur du champ datetime-local : on l'affiche telle quelle (heure saisie).
 */
export function ApercuEvenement({
  titre,
  type,
  debut,
  lieu,
  affiche,
}: {
  titre: string
  type: string
  debut: string
  lieu: string
  affiche: string | null
}) {
  // La saisie est une heure « murale » : on la lit en UTC pour l'afficher sans décalage (Abidjan = UTC)
  const iso = debut ? `${debut}:00Z` : ""
  const infos = [iso ? heure(iso) : "", lieu].filter(Boolean).join(" · ")
  return (
    <section aria-label="Aperçu sur le site" className="flex min-w-0 flex-col gap-3.5">
      <span className="text-[13px] font-bold uppercase tracking-[.08em] text-texte">Aperçu sur le site</span>
      <Carte className="overflow-hidden">
        <div className="relative">
          {affiche ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={affiche} alt="" className="block h-[170px] w-full object-cover" />
          ) : (
            <div className="flex h-[170px] w-full items-center justify-center bg-brume text-gris">
              <ImageIcon className="size-8" strokeWidth={1.6} aria-hidden="true" />
              <span className="sr-only">Pas d&apos;affiche</span>
            </div>
          )}
          {iso && (
            <span className="absolute -bottom-[26px] left-4">
              <MiniDate date={iso} />
            </span>
          )}
        </div>
        <div className="flex flex-col gap-2 px-5 pb-5 pt-[38px]">
          {type && <span className="text-xs font-bold uppercase tracking-[.08em] text-surtitre">{type}</span>}
          <span className="break-words font-serif text-2xl leading-tight text-encre">{titre || "Titre de l'événement"}</span>
          {infos && <span className="text-sm text-texte">{infos}</span>}
          <span
            aria-hidden="true"
            className="mt-1.5 inline-flex min-h-11 items-center self-start rounded-full bg-vert px-5 text-sm font-bold text-white"
          >
            S&apos;inscrire
          </span>
        </div>
      </Carte>
    </section>
  )
}
