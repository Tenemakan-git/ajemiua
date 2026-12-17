import Link from "next/link"
import type { ReactNode } from "react"
import {
  BlocDate,
  CONTENEUR,
  LienBouton,
  Message,
  NoteExemple,
  Photo,
  Surtitre,
  Titre,
  urlMedia,
} from "@/components/site/elements"
import { dateCourte, formater } from "@/lib/dates"
import { debutEvenement, lienEvenement, resumeEvenement } from "@/lib/evenements"
import { PHOTOS } from "@/lib/site"
import { cn } from "@/lib/utils"
import type { Actualite, Evenement, GalerieMedia } from "@/types"

function EnTete({ surtitre, titre, clair, children }: { surtitre: string; titre: string; clair?: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-2.5">
        <Surtitre clair={clair}>{surtitre}</Surtitre>
        <Titre>{titre}</Titre>
      </div>
      {children}
    </div>
  )
}

const ETIQUETTE = "text-[13px] font-bold uppercase tracking-[.06em] text-surtitre"
const TITRE_LIEN = "font-serif leading-[1.2] transition-colors group-hover:text-[#0A6FA3]"

interface Liste<T> {
  donnees: T[]
  chargement: boolean
  exemple: boolean
}

export function Agenda({ donnees, chargement, exemple }: Liste<Evenement>) {
  const [premier, ...suivants] = donnees
  return (
    <section className={cn(CONTENEUR, "flex flex-col gap-9 pb-10 pt-20 sm:pt-[110px]")}>
      <EnTete surtitre="Agenda" titre="Les prochains rendez-vous">
        <LienBouton href="/evenements" variante="contour" taille="sm">
          Tous les événements
        </LienBouton>
      </EnTete>

      {!premier ? (
        <Message>
          {chargement ? "Chargement des événements…" : "Aucun événement annoncé pour le moment. Revenez bientôt."}
        </Message>
      ) : (
        <div className="flex flex-wrap gap-7">
          <article className="flex min-w-0 flex-[1.4_1_min(100%,560px)] flex-wrap overflow-hidden rounded-[26px] border border-trait bg-white shadow-carte">
            <div className="fond-motif relative min-h-[300px] flex-[1_1_260px]">
              {premier.media && (
                <>
                  <Photo src={urlMedia(premier.media)} sizes="400px" className="scale-110 opacity-60 blur-lg" />
                  <Photo src={urlMedia(premier.media)} alt={`Affiche : ${premier.titre}`} sizes="400px" className="object-contain" />
                </>
              )}
            </div>
            <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-3.5 p-6 sm:p-8">
              <div className="flex items-center gap-3.5">
                <BlocDate date={debutEvenement(premier)} grand />
                <span className="flex flex-col gap-1">
                  <span className="text-[13px] font-bold uppercase tracking-[.1em] text-surtitre">{premier.type}</span>
                  <span className="text-[13px] font-medium text-gris">{resumeEvenement(premier)}</span>
                </span>
              </div>
              <h3 className="font-serif text-[30px] font-medium leading-[1.15]">{premier.titre}</h3>
              <p className="line-clamp-4 text-[15px] leading-[1.6] text-gris">{premier.description}</p>
              <div className="mt-auto flex flex-wrap items-center gap-x-[18px] gap-y-3 border-t border-trait pt-4">
                <LienBouton href={lienEvenement(premier)}>S’inscrire</LienBouton>
                {Boolean(premier.inscriptions_count) && (
                  <span className="text-sm text-gris">
                    <strong className="text-encre">{premier.inscriptions_count}</strong>{" "}
                    {premier.inscriptions_count === 1 ? "inscrit" : "inscrits"}
                  </span>
                )}
              </div>
            </div>
          </article>

          {suivants.length > 0 && (
            <div className="flex min-w-0 flex-[1_1_min(100%,340px)] flex-col gap-4">
              {suivants.slice(0, 3).map((e) => (
                <Link
                  key={e.id}
                  href={lienEvenement(e)}
                  className="group flex items-center gap-[18px] rounded-[20px] border border-trait p-3.5 hover:border-bordure hover:shadow-carte"
                >
                  <span className="fond-motif relative size-[92px] flex-none overflow-hidden rounded-[14px] sm:size-[116px]">
                    {e.media && <Photo src={urlMedia(e.media)} sizes="116px" />}
                  </span>
                  <span className="flex min-w-0 flex-col gap-1.5">
                    <span className={ETIQUETTE}>
                      {formater(debutEvenement(e), { day: "numeric", month: "short" })} · {e.type}
                    </span>
                    <span className={cn(TITRE_LIEN, "text-[21px]")}>{e.titre}</span>
                    <span className="text-[13px] text-gris">{resumeEvenement(e)}</span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
      <NoteExemple visible={exemple} />
    </section>
  )
}

export function Actualites({ donnees, chargement, exemple }: Liste<Actualite>) {
  return (
    <section className={cn(CONTENEUR, "flex flex-col gap-9 py-20 sm:pb-[110px]")}>
      <EnTete surtitre="Actualités" titre="La vie de l’association">
        <LienBouton href="/actualites" variante="contour" taille="sm">
          Toutes les actualités
        </LienBouton>
      </EnTete>
      {donnees.length === 0 ? (
        <Message>{chargement ? "Chargement des actualités…" : "Aucune actualité pour le moment."}</Message>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-7">
          {donnees.slice(0, 3).map((a) => (
            <Link key={a.id} href={a.id > 0 ? `/actualites/${a.id}` : "/actualites"} className="group flex max-w-[620px] flex-col gap-4">
              <span className="fond-motif relative aspect-[4/3] w-full overflow-hidden rounded-[20px]">
                {a.media && <Photo src={urlMedia(a.media)} sizes="(min-width: 1024px) 400px, 100vw" />}
              </span>
              <span className={ETIQUETTE}>
                {a.type} · {dateCourte(a.date)}
              </span>
              <span className={cn(TITRE_LIEN, "text-2xl")}>{a.titre}</span>
              <span className="line-clamp-3 text-[15px] leading-[1.6] text-gris">{a.contenu}</span>
            </Link>
          ))}
        </div>
      )}
      <NoteExemple visible={exemple} />
    </section>
  )
}

const PHOTOS_VITRINE = [
  { src: PHOTOS.soeursGroupe, alt: "Groupe de sœurs de l’AJEMIUA" },
  { src: PHOTOS.freresDuo, alt: "Deux frères de l’AJEMIUA" },
  { src: PHOTOS.soeursDuo, alt: "Deux membres de l’AJEMIUA" },
]

export function ApercuGalerie({ donnees, exemple }: Liste<GalerieMedia>) {
  const recentes = donnees.flatMap((m) =>
    m.type === "photo" && m.image ? [{ src: urlMedia(m.image), alt: m.titre || "Photo de l’AJEMIUA" }] : [],
  )
  const [grande, arche, petite] = !exemple && recentes.length >= 3 ? recentes : PHOTOS_VITRINE
  const total = exemple ? 0 : donnees.length

  return (
    <section className="relative overflow-hidden bg-vert text-white">
      <Photo src={PHOTOS.amphiAssemblee} sizes="100vw" className="scale-[1.03] blur-[3px] saturate-[.9]" />
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,74,49,.84)_0%,rgba(11,74,49,.62)_50%,rgba(11,74,49,.86)_100%)]"
      />
      <div className={cn(CONTENEUR, "relative flex flex-col gap-9 py-20 sm:py-[100px]")}>
        <EnTete surtitre="Galerie" titre="L’AJEMIUA en images" clair>
          <LienBouton href="/galerie" variante="contourClair" taille="sm">
            Voir toute la galerie
          </LienBouton>
        </EnTete>
        <div className="grid auto-rows-[160px] grid-cols-2 gap-4 sm:auto-rows-[220px] lg:grid-cols-4">
          <div className="relative col-span-2 row-span-2 overflow-hidden rounded-[22px]">
            <Photo src={grande.src} alt={grande.alt} sizes="(min-width: 1024px) 600px, 100vw" className="object-[50%_35%]" />
          </div>
          <div className="relative row-span-2 overflow-hidden rounded-[999px_999px_22px_22px]">
            <Photo src={arche.src} alt={arche.alt} sizes="(min-width: 1024px) 300px, 50vw" />
          </div>
          <div className="relative overflow-hidden rounded-[22px]">
            <Photo src={petite.src} alt={petite.alt} sizes="(min-width: 1024px) 300px, 50vw" />
          </div>
          <Link
            href="/galerie"
            className="relative flex flex-col justify-end gap-1 overflow-hidden rounded-[22px] p-[18px] sm:p-[22px]"
          >
            <Photo src={PHOTOS.cours} sizes="300px" className="scale-110 blur-[4px]" />
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,74,49,.45)_0%,rgba(11,74,49,.8)_100%)]"
            />
            {total > 3 && <span className="relative mb-auto font-serif text-[56px] leading-none">{total}</span>}
            <span className="relative text-sm font-semibold leading-[1.4]">photos et vidéos de nos activités</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
