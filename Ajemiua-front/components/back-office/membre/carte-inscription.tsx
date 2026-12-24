"use client"

import { urlMedia } from "@/lib/api"
import { CalendarDays, Clock, MapPin, QrCode } from "lucide-react"
import { formater, jourISO, majuscule } from "@/lib/dates"
import { debutEvenement, horaireEvenement, lienEvenement } from "@/lib/evenements"
import { cn } from "@/lib/utils"
import type { Evenement, User } from "@/types"
import { Bouton, Etiquette, LienBouton } from "../ui"
import { accorder } from "./coque-membre"

/** « Aujourd'hui », « Demain », « Dans 23 jours » (jours du calendrier d'Abidjan) */
export function delaiAvant(e: Evenement, maintenant = new Date()): string {
  const jours = Math.round(
    (Date.parse(jourISO(debutEvenement(e))) - Date.parse(jourISO(maintenant))) / 86_400_000,
  )
  if (jours <= 0) return "Aujourd'hui"
  if (jours === 1) return "Demain"
  return `Dans ${jours} jours`
}

/** Étiquettes d'une inscription : inscrit·e, type d'événement, délai éventuel */
export function EtiquettesInscription({
  user,
  evenement,
  delai,
  avecType = true,
}: {
  user: User
  evenement: Evenement
  delai?: boolean
  /** faux quand le type est déjà écrit à côté (LigneEvenement) */
  avecType?: boolean
}) {
  return (
    <span className="flex flex-wrap gap-2">
      <Etiquette ton="ok">{accorder(user, "Inscrit", "Inscrite")}</Etiquette>
      {avecType && evenement.type && <Etiquette ton="bleu">{evenement.type}</Etiquette>}
      {delai && <Etiquette ton="gris">{delaiAvant(evenement)}</Etiquette>}
    </span>
  )
}

/** Une inscription à venir, en grand : affiche, étiquettes, date, horaire et lieu */
export function CarteInscription({
  user,
  evenement,
  enAvant,
  onBillet,
}: {
  user: User
  evenement: Evenement
  /** la plus proche : bordure bleue */
  enAvant?: boolean
  /** affiche « Mon billet » */
  onBillet?: () => void
}) {
  const horaire = horaireEvenement(evenement)
  return (
    <article
      className={cn(
        "flex flex-wrap overflow-hidden rounded-[22px] border bg-white",
        enAvant ? "border-2 border-bleu-fonce" : "border-trait",
      )}
    >
      {evenement.media && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={urlMedia(evenement.media)}
          alt=""
          className="max-h-[260px] min-h-[180px] max-w-full flex-[1_1_220px] object-cover"
        />
      )}
      <div className="flex min-w-0 flex-[999_1_280px] flex-col gap-3 p-5 sm:px-[26px] sm:py-6">
        <EtiquettesInscription user={user} evenement={evenement} delai />
        <h3 className="font-serif text-[24px] font-medium leading-tight text-encre sm:text-[26px]">{evenement.titre}</h3>
        <ul className="flex flex-wrap gap-x-[18px] gap-y-1.5 text-sm text-gris">
          <li className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-4 flex-none" strokeWidth={1.9} aria-hidden="true" />
            {majuscule(formater(debutEvenement(evenement), { weekday: "short", day: "numeric", month: "long", year: "numeric" }))}
          </li>
          {horaire && (
            <li className="inline-flex items-center gap-1.5">
              <Clock className="size-4 flex-none" strokeWidth={1.9} aria-hidden="true" />
              {horaire}
            </li>
          )}
          {evenement.lieu_nom && (
            <li className="inline-flex items-center gap-1.5">
              <MapPin className="size-4 flex-none" strokeWidth={1.9} aria-hidden="true" />
              {evenement.lieu_nom}
            </li>
          )}
        </ul>
        <div className="mt-2 flex flex-wrap gap-2.5">
          {onBillet && (
            <Bouton variante="vert" taille="sm" onClick={onBillet}>
              <QrCode className="size-4" strokeWidth={1.9} aria-hidden="true" />
              Mon billet
              <span className="sr-only"> pour {evenement.titre}</span>
            </Bouton>
          )}
          <LienBouton href={lienEvenement(evenement)} variante="discret" taille="sm">
            Voir l&apos;événement
          </LienBouton>
        </div>
      </div>
    </article>
  )
}
