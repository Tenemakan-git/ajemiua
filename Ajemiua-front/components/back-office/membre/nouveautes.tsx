"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { api, urlMedia } from "@/lib/api"
import type { Actualite, GalerieMedia, RessourceIslamique } from "@/types"
import { Etiquette, type Ton } from "../ui"

/** Mémorise la visite précédente de Mon espace (sur cet appareil) */
const CLE_VISITE = "ajemiua:derniere-visite-espace"

function visitePrecedente(): number | null {
  try {
    const avant = Number(localStorage.getItem(CLE_VISITE)) || null
    localStorage.setItem(CLE_VISITE, String(Date.now()))
    return avant
  } catch {
    return null
  }
}

const temps = (iso?: string | null) => (iso ? new Date(iso).getTime() || 0 : 0)

/** « Aujourd'hui », « Hier », « Il y a 4 jours », « Il y a 3 semaines » */
function ilYa(iso?: string | null): string {
  const jours = Math.floor((Date.now() - temps(iso)) / 86_400_000)
  if (jours <= 0) return "Aujourd'hui"
  if (jours === 1) return "Hier"
  if (jours < 14) return `Il y a ${jours} jours`
  if (jours < 60) return `Il y a ${Math.floor(jours / 7)} semaines`
  return `Il y a ${Math.floor(jours / 30)} mois`
}

const plusRecent = <T extends { created_at?: string }>(liste: T[]) =>
  [...liste].sort((a, b) => temps(b.created_at) - temps(a.created_at))[0]

interface Tuile {
  cle: string
  href: string
  etiquette: string
  ton: Ton
  titre: string
  quand: string
  image?: string | null
  livre?: string
}

/**
 * « Nouveau depuis ta dernière visite » : la dernière actualité, la dernière ressource et les derniers
 * médias de la galerie. Sans nouveauté depuis la visite précédente, le bloc montre les plus récents.
 */
export function Nouveautes() {
  const [donnees, setDonnees] = useState<{
    actualites: Actualite[]
    ressources: RessourceIslamique[]
    galerie: GalerieMedia[]
  } | null>(null)
  const [depuis, setDepuis] = useState<number | null>(null)

  useEffect(() => {
    setDepuis(visitePrecedente())
    const vide = <T,>() => [] as T[]
    Promise.all([
      api.actualites.listerPublic().catch(vide<Actualite>),
      api.ressources.listerPublic().catch(vide<RessourceIslamique>),
      api.galerie.listerPublic().catch(vide<GalerieMedia>),
    ]).then(([actualites, ressources, galerie]) => setDonnees({ actualites, ressources, galerie }))
  }, [])

  const tuiles = useMemo<Tuile[]>(() => {
    if (!donnees) return []
    const liste: Tuile[] = []
    const actu = plusRecent(donnees.actualites)
    if (actu)
      liste.push({
        cle: "actu",
        href: `/actualites/${actu.id}`,
        etiquette: "Actualité",
        ton: "bleu",
        titre: actu.titre,
        quand: ilYa(actu.created_at),
        image: actu.media ? urlMedia(actu.media) : null,
      })
    const res = plusRecent(donnees.ressources)
    if (res)
      liste.push({
        cle: "res",
        href: `/resources`,
        etiquette: res.type === "pdf" ? "PDF" : res.type === "video" ? "Vidéo" : res.type === "audio" ? "Audio" : "Article",
        ton: "ok",
        titre: res.titre,
        quand: ilYa(res.created_at).replace(/^Il y a/, "Ajouté il y a").replace(/^Hier$/, "Ajouté hier"),
        image: res.image_couverture ? urlMedia(res.image_couverture) : null,
        livre: res.titre,
      })
    const medias = [...donnees.galerie].sort((a, b) => temps(b.created_at) - temps(a.created_at))
    if (medias[0]) {
      const seuil = depuis ?? temps(medias[0].created_at) - 7 * 86_400_000
      const nouveaux = medias.filter((m) => temps(m.created_at) > seuil)
      const n = Math.max(nouveaux.length, 1)
      const photos = nouveaux.every((m) => m.type === "photo")
      liste.push({
        cle: "gal",
        href: "/galerie",
        etiquette: "Galerie",
        ton: "or",
        titre:
          n > 1 ? `${n} ${photos ? "nouvelles photos" : "nouveaux médias"}${medias[0].titre ? ` : ${medias[0].titre}` : ""}` : medias[0].titre,
        quand: ilYa(medias[0].created_at),
        image: urlMedia(medias[0].image),
      })
    }
    return liste
  }, [donnees, depuis])

  if (donnees && tuiles.length === 0) return null
  const nouveau = depuis !== null && donnees
    ? [plusRecent(donnees.actualites), plusRecent(donnees.ressources), plusRecent(donnees.galerie)].some(
        (x) => x && temps(x.created_at) > depuis,
      )
    : true

  return (
    <section aria-labelledby="nouveautes">
      <h2 id="nouveautes" className="mb-3.5 font-serif text-2xl font-medium text-encre">
        {nouveau ? "Nouveau depuis ta dernière visite" : "Les dernières nouveautés"}
      </h2>
      <div className="grid gap-[18px] sm:grid-cols-3">
        {!donnees
          ? [0, 1, 2].map((i) => <div key={i} className="h-[214px] animate-pulse rounded-[22px] bg-white" />)
          : tuiles.map((t) => (
              <Link
                key={t.cle}
                href={t.href}
                className="overflow-hidden rounded-[22px] border border-trait bg-white text-encre transition-colors hover:border-vert"
              >
                {t.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.image} alt="" className="block h-[130px] w-full object-cover" />
                ) : (
                  <div className="flex h-[130px] items-center justify-center bg-[#F4EEDF]">
                    <span className="flex h-[100px] w-[74px] items-center justify-center rounded-[3px_8px_8px_3px] bg-[linear-gradient(90deg,#08321F_0_7px,#0E5A3C_7px)] p-2 text-center text-[11px] font-semibold leading-tight text-[#F1D9A6] shadow-[4px_6px_12px_rgba(0,0,0,.25)]">
                      <span className="line-clamp-4">{t.livre ?? t.titre}</span>
                    </span>
                  </div>
                )}
                <div className="px-4 pb-4 pt-3.5">
                  <Etiquette ton={t.ton}>{t.etiquette}</Etiquette>
                  <div className="mt-2 line-clamp-2 font-bold leading-[1.35]">{t.titre}</div>
                  <div className="mt-1.5 text-xs text-gris">{t.quand}</div>
                </div>
              </Link>
            ))}
      </div>
    </section>
  )
}
