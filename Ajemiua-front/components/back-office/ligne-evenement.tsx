"use client"

import type { ReactNode } from "react"
import { DataService } from "@/lib/api/data"
import { debutEvenement, resumeEvenement } from "@/lib/evenements"
import type { Evenement } from "@/types"
import { cn } from "@/lib/utils"
import { MiniDate } from "./ui"

/**
 * Une ligne d'événement : date, affiche, titre, type et lieu, nombre d'inscrits, puis des actions.
 * Utilisée par le tableau de bord, la liste des événements du bureau et Mon espace.
 */
export function LigneEvenement({
  evenement,
  actions,
  complement,
  className,
}: {
  evenement: Evenement
  actions?: ReactNode
  /** sous le titre, à la place du nombre d'inscrits */
  complement?: ReactNode
  className?: string
}) {
  const inscrits = evenement.inscriptions_count ?? 0
  const infos = [evenement.type, resumeEvenement(evenement)].filter(Boolean).join(" · ")
  return (
    <div className={cn("flex flex-wrap items-center gap-4 border-t border-[#EEF2EF] py-4 first:border-t-0", className)}>
      <MiniDate date={debutEvenement(evenement)} taille={52} />
      {evenement.media && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={DataService.getMediaUrl(evenement.media)}
          alt=""
          className="hidden size-16 flex-none rounded-xl object-cover sm:block"
        />
      )}
      <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-1.5">
        <span className="text-base font-bold text-encre">{evenement.titre}</span>
        {infos && <span className="text-[13px] text-gris">{infos}</span>}
        {complement ?? (
          <span className="text-[13px] font-semibold text-texte">
            {inscrits} inscrit{inscrits > 1 ? "s" : ""}
          </span>
        )}
      </div>
      {actions && <div className="flex flex-none gap-2">{actions}</div>}
    </div>
  )
}
