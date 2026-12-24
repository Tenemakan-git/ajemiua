"use client"

import { api } from "@/lib/api"
import { useMemo, useState } from "react"
import { MapPin } from "lucide-react"
import { Bouton, Message, NoteExemple, Pastille, Photo, Surtitre, Titre, urlMedia } from "@/components/site/elements"
import { useDonnees } from "@/hooks/use-donnees"
import { SignalerEspace } from "./signaler-espace"
import { ESPACES_EXEMPLE } from "@/lib/exemples"
import { cn } from "@/lib/utils"
import type { PrayerSpace } from "@/types"

const chargerEspaces = () => api.espaces.listerPublic()

function lienItineraire(e: PrayerSpace): string | null {
  if (e.map_url) return e.map_url
  if (e.latitude && e.longitude) return `https://www.google.com/maps/dir/?api=1&destination=${e.latitude},${e.longitude}`
  return null
}

/** Mosquée dessinée, à la place d'une photo pas encore ajoutée */
function SansPhoto() {
  return (
    <div role="img" aria-label="Photo à venir" className="fond-motif flex size-full items-center justify-center">
      <svg width="120" height="100" viewBox="0 0 120 100" aria-hidden="true">
        <g fill="#CFE0D6">
          <path d="M30 60 Q30 30 60 24 Q90 30 90 60Z" />
          <rect x="58" y="10" width="4" height="16" />
          <rect x="20" y="58" width="80" height="40" />
          <rect x="8" y="34" width="8" height="64" />
          <rect x="104" y="34" width="8" height="64" />
        </g>
        <path d="M52 98 V80 Q52 70 60 70 Q68 70 68 80 V98Z" fill="#E9F1EC" />
      </svg>
    </div>
  )
}

function CarteEspace({ espace, principal }: { espace: PrayerSpace; principal?: boolean }) {
  const itineraire = lienItineraire(espace)
  const photo = espace.images?.find(Boolean)
  return (
    <article
      className={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-[26px] border border-trait bg-white",
        principal ? "flex-[1.5_1_min(100%,560px)]" : "flex-[1_1_min(100%,340px)]",
      )}
    >
      <div className={cn("relative", principal ? "h-[260px] sm:h-[340px]" : "h-[220px]")}>
        {photo ? <Photo src={urlMedia(photo)} alt={espace.name} sizes="(min-width: 1024px) 700px, 100vw" /> : <SansPhoto />}
        <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-[7px] text-xs font-semibold text-vert">
          {espace.campus}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3.5 px-7 pb-7 pt-[26px]">
        <div className="flex flex-col gap-1">
          <h3 className={cn("font-serif font-medium", principal ? "text-[32px]" : "text-[26px]")}>{espace.name}</h3>
          <span className="text-[15px] text-gris">{espace.location}</span>
        </div>
        {espace.description && <p className="text-[15px] leading-[1.6] text-texte">{espace.description}</p>}
        {espace.facilities?.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {espace.facilities.map((f) => (
              <li key={f} className="inline-flex min-h-8 items-center rounded-full bg-brume px-3 text-[13px] font-semibold text-texte">
                {f}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-trait pt-4">
          <span className="text-sm text-texte">
            {espace.capacity ? (
              <>
                <strong className="text-lg text-vert">{espace.capacity}</strong> places
              </>
            ) : null}
          </span>
          {itineraire && (
            <a
              href={itineraire}
              target="_blank"
              rel="noreferrer"
              className={cn(
                "inline-flex min-h-[46px] items-center gap-2 rounded-full px-5 text-sm font-bold transition-colors",
                principal ? "bg-vert text-white hover:bg-ajemiua-accent" : "border border-vert text-vert hover:bg-vert hover:text-white",
              )}
            >
              <MapPin className="size-4" aria-hidden="true" />
              Itinéraire
            </a>
          )}
        </div>
      </div>
    </article>
  )
}

function Signaler() {
  const [ouvert, setOuvert] = useState(false)
  return (
    <div className="flex min-w-0 flex-[1_1_min(100%,340px)] flex-col justify-center gap-3.5 rounded-[26px] bg-bleu-pale p-8">
      <span className="font-serif text-[28px] leading-[1.2]">Vous connaissez un autre lieu de prière ?</span>
      <span className="text-[15px] leading-[1.6] text-texte">
        Signalez-le au bureau : nous l’ajouterons à la liste après vérification.
      </span>
      <Bouton variante="bleu" taille="sm" className="min-h-12 self-start" onClick={() => setOuvert(true)}>
        Signaler un espace
      </Bouton>
      <SignalerEspace ouvert={ouvert} onFermer={() => setOuvert(false)} />
    </div>
  )
}

export function ListeEspaces() {
  const { donnees, chargement, exemple } = useDonnees(chargerEspaces, ESPACES_EXEMPLE)
  const [campus, setCampus] = useState<string | null>(null)

  const listeCampus = useMemo(() => [...new Set(donnees.map((e) => e.campus).filter(Boolean))].sort(), [donnees])
  const visibles = campus ? donnees.filter((e) => e.campus === campus) : donnees
  const [premier, second, ...autres] = visibles

  return (
    <section className="mx-auto flex max-w-[1280px] flex-col gap-8 px-5 pt-20 sm:px-10 sm:pt-[110px]">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex max-w-[620px] flex-col gap-3.5">
          <Surtitre>Sur le campus</Surtitre>
          <Titre>Où prier à l’IUA.</Titre>
        </div>
        {listeCampus.length > 1 && (
          <div className="flex flex-wrap gap-2">
            <Pastille actif={campus === null} onClick={() => setCampus(null)}>
              Tous les campus
            </Pastille>
            {listeCampus.map((c) => (
              <Pastille key={c} actif={campus === c} onClick={() => setCampus(c)}>
                {c}
              </Pastille>
            ))}
          </div>
        )}
      </div>

      {!premier ? (
        <>
          <Message>
            {chargement ? "Chargement des espaces de prière…" : "La liste des espaces de prière sera bientôt disponible."}
          </Message>
          {!chargement && (
            <div className="flex">
              <Signaler />
            </div>
          )}
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-6">
            <CarteEspace espace={premier} principal />
            {second ? (
              <div className="flex min-w-0 flex-[1_1_min(100%,340px)] flex-col gap-6">
                <CarteEspace espace={second} />
              </div>
            ) : (
              <Signaler />
            )}
          </div>
          {second && (
            <div className="flex flex-wrap gap-6">
              {autres.map((e) => (
                <CarteEspace key={e.id} espace={e} />
              ))}
              <Signaler />
            </div>
          )}
        </>
      )}
      <NoteExemple visible={exemple} />
    </section>
  )
}
