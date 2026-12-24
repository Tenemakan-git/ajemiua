"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { ChevronDown, Image as IconeImage, Play, Search, Video, X } from "lucide-react"
import { Footer } from "@/components/layout/footer"
import { Header } from "@/components/layout/header"
import { albumsDe, chargerGalerie, dateMedia, dureeVideo, sourceMedia, type Album } from "@/components/galerie/outils"
import { Visionneuse } from "@/components/galerie/visionneuse"
import { Bouton, FilAriane, Message, NoteExemple, Surtitre } from "@/components/site/elements"
import { useDonnees } from "@/hooks/use-donnees"
import { useToast } from "@/hooks/use-toast"
import { dateCourte, dateLongue, formater } from "@/lib/dates"
import { GALERIE_EXEMPLE } from "@/lib/exemples"
import { PHOTOS } from "@/lib/site"
import { cn } from "@/lib/utils"
import type { GalerieMedia } from "@/types"

type Filtre = "tout" | "photo" | "video"
type Tri = "recents" | "anciens"
const PAR_PAGE = 12
/** Hauteurs variées pour la mosaïque */
const HAUTEURS = ["h-[300px]", "h-[420px]", "h-[260px]", "h-[380px]", "h-[280px]", "h-[340px]"]

const normaliser = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

const nombre = (n: number) => n.toLocaleString("fr-FR")

function Vignette({ media, className, sizes }: { media: GalerieMedia; className?: string; sizes: string }) {
  const source = sourceMedia(media)
  if (!source) return null
  return media.type === "video" ? (
    <video src={`${source}#t=0.5`} preload="metadata" muted playsInline className={cn("size-full object-cover", className)} />
  ) : (
    <Image src={source} alt="" fill sizes={sizes} className={cn("object-cover", className)} />
  )
}

export default function GaleriePage() {
  const { donnees, chargement, erreur, exemple } = useDonnees(chargerGalerie, GALERIE_EXEMPLE)
  const { toast } = useToast()

  const [filtre, setFiltre] = useState<Filtre>("tout")
  const [tri, setTri] = useState<Tri>("recents")
  const [recherche, setRecherche] = useState("")
  const [rechercheOuverte, setRechercheOuverte] = useState(false)
  const [visibles, setVisibles] = useState(PAR_PAGE)
  const [ouvert, setOuvert] = useState<number | null>(null)
  const [categorie, setCategorie] = useState<string | null>(null)
  const [album, setAlbum] = useState<string | null>(null)
  const [tousLesAlbums, setTousLesAlbums] = useState(false)

  const photos = donnees.filter((m) => m.type === "photo")
  const videos = donnees.filter((m) => m.type === "video")
  const albums = useMemo(() => albumsDe(donnees), [donnees])
  const categories = useMemo(
    () => [...new Set(donnees.map((m) => m.categorie?.trim()).filter((c): c is string => !!c))],
    [donnees],
  )

  const liste = useMemo(() => {
    const q = normaliser(recherche.trim())
    const res = donnees.filter(
      (m) =>
        (filtre === "tout" || m.type === filtre) &&
        (!categorie || m.categorie === categorie) &&
        (!album || m.album?.trim() === album) &&
        (!q || normaliser([m.titre, m.description, m.album, m.categorie].filter(Boolean).join(" ")).includes(q)),
    )
    const parDate = [...res].sort((a, b) => dateMedia(b).localeCompare(dateMedia(a)) || b.id - a.id)
    return tri === "recents" ? parDate : parDate.reverse()
  }, [donnees, filtre, categorie, album, recherche, tri])

  useEffect(() => setVisibles(PAR_PAGE), [filtre, categorie, album, recherche, tri])

  const ouvrirAlbum = (a: Album) => {
    setAlbum(a.nom)
    setCategorie(null)
    setFiltre("tout")
    document.getElementById("toutes-les-photos")?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  // La visionneuse parcourt la liste affichée (filtres compris)
  const [parcours, setParcours] = useState<GalerieMedia[]>([])
  const ouvrir = useCallback((liste: GalerieMedia[], m: GalerieMedia) => {
    setParcours(liste)
    setOuvert(liste.findIndex((x) => x.id === m.id))
  }, [])

  // Lien partagé : /galerie#media-12 ouvre directement la photo
  useEffect(() => {
    if (chargement) return
    const depuisAncre = () => {
      const id = Number(window.location.hash.match(/^#media-(-?\d+)$/)?.[1])
      const cible = Number.isFinite(id) ? donnees.find((m) => m.id === id) : undefined
      if (cible) ouvrir(donnees, cible)
    }
    depuisAncre()
    window.addEventListener("hashchange", depuisAncre)
    return () => window.removeEventListener("hashchange", depuisAncre)
  }, [chargement, donnees, ouvrir])

  const fermer = () => {
    setOuvert(null)
    if (window.location.hash.startsWith("#media-")) history.replaceState(null, "", window.location.pathname)
  }

  const partager = async (m: GalerieMedia) => {
    const url = `${window.location.origin}/galerie#media-${m.id}`
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: m.titre || "Galerie AJEMIUA", text: m.description || m.titre, url })
        return
      }
      await navigator.clipboard.writeText(url)
      toast({ title: "Lien copié", description: "Le lien de la photo est dans le presse-papiers." })
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return
      toast({ title: "Impossible de partager ce lien", variant: "destructive" })
    }
  }

  // Fond du bandeau : les photos de la galerie, ou celles du site en attendant
  const fond = photos.length >= 6 ? photos.slice(0, 6).map((m) => sourceMedia(m) as string) : [
    PHOTOS.diplomees,
    PHOTOS.amphiConference,
    PHOTOS.freresDuo,
    PHOTOS.repasSolidarite,
    PHOTOS.diplomeesScene,
    PHOTOS.soeursSourires,
  ]

  // Album à la une : celui que le bureau a mis en avant, sinon le plus récent
  const albumUne = albums.find((a) => a.aLaUne) ?? albums[0]
  const photosUne = albumUne && albumUne.photos >= 4 ? albumUne.medias.filter((m) => m.type === "photo") : photos
  const une = photosUne.slice(0, 4)
  const premiere = une[0]
  const autres = photosUne.length - 3
  const premierAlbum = albums.at(-1)?.date.slice(0, 4)

  const stats: (readonly [string, string])[] = (
    [
      [photos.length, photos.length > 1 ? "photos" : "photo"],
      [videos.length, videos.length > 1 ? "vidéos" : "vidéo"],
      [albums.length, albums.length > 1 ? "albums" : "album"],
    ] as const
  )
    .filter(([n]) => n > 0)
    .map(([n, libelle]): readonly [string, string] => [nombre(n), libelle])
  if (premierAlbum) stats.push([premierAlbum, "premier album"])
  const albumsAffiches = tousLesAlbums ? albums : albums.slice(0, 4)

  return (
    <div className="flex min-h-screen flex-col bg-white text-encre">
      <main className="flex-1">
        {/* Bandeau */}
        <section className="relative overflow-hidden bg-vert-nuit text-white">
          <div aria-hidden="true" className="absolute inset-0 grid grid-cols-3 gap-1.5 opacity-75 sm:grid-cols-6">
            {fond.map((src, i) => (
              <div key={src} className={cn("relative", i > 2 && "max-sm:hidden")}>
                <Image src={src} alt="" fill sizes="17vw" priority={i < 3} className="object-cover blur-[2px] saturate-[.85]" />
              </div>
            ))}
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,48,31,.72)_0%,rgba(8,48,31,.8)_60%,rgba(8,48,31,.92)_100%)]"
          />
          <Header variant="transparent" />
          <div className="relative mx-auto flex max-w-[1280px] flex-col items-center gap-[18px] px-5 pb-16 pt-12 text-center sm:px-10">
            <FilAriane page="Galerie" clair />
            <h1 className="font-serif text-[clamp(46px,5.4vw,78px)] font-medium leading-none tracking-[-.02em]">
              Nos moments <em className="text-bleu-clair">forts</em>
            </h1>
            <p className="max-w-[36em] text-lg leading-[1.6] text-menthe sm:text-[19px]">
              Remises de diplômes, conférences, journées de solidarité et instants de fraternité : la vie de l’association à
              l’IUA, en photos et en vidéos.
            </p>
            {!chargement && donnees.length > 0 && (
              <dl className="mt-2.5 flex overflow-hidden rounded-[20px] border border-white/15">
                {stats.map(([valeur, libelle], i) => (
                  <div key={libelle} className={cn("flex flex-col-reverse gap-0.5 px-[30px] py-4", i > 0 && "border-l border-white/15")}>
                    <dt className="text-[13px] text-menthe-fonce">{libelle}</dt>
                    <dd className="font-serif text-[34px] leading-none">{valeur}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>

        {/* Filtres */}
        <div className="sticky top-0 z-20 border-b border-[#E4ECE7] bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3.5 px-5 py-4 sm:px-10">
            <div role="tablist" aria-label="Type de média" className="inline-flex rounded-full bg-[#EEF5F1] p-1">
              {(
                [
                  ["tout", "Tout", null],
                  ["photo", "Photos", IconeImage],
                  ["video", "Vidéos", Video],
                ] as const
              ).map(([cle, libelle, Icone]) => (
                <button
                  key={cle}
                  type="button"
                  role="tab"
                  aria-selected={filtre === cle}
                  onClick={() => setFiltre(cle)}
                  className={cn(
                    "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-sm transition-colors",
                    filtre === cle ? "bg-white font-bold text-vert shadow-[0_2px_6px_rgba(11,74,49,.1)]" : "font-semibold text-[#4A6357]",
                  )}
                >
                  {Icone && <Icone className="size-4" aria-hidden="true" />}
                  {libelle}
                </button>
              ))}
            </div>
            {(categories.length > 0 || album) && (
              <div role="group" aria-label="Catégorie" className="flex min-w-0 flex-[1_1_100%] flex-wrap gap-2 lg:order-last">
                {album ? (
                  <button
                    type="button"
                    onClick={() => setAlbum(null)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-vert px-3.5 text-sm font-bold text-white"
                  >
                    Album : {album}
                    <X className="size-4" aria-label="Retirer le filtre" />
                  </button>
                ) : (
                  [null, ...categories].map((c) => (
                    <button
                      key={c ?? "toutes"}
                      type="button"
                      aria-pressed={categorie === c}
                      onClick={() => setCategorie(c)}
                      className={cn(
                        "inline-flex min-h-9 items-center rounded-full border px-3.5 text-sm transition-colors",
                        categorie === c ? "border-vert bg-vert font-bold text-white" : "border-bordure font-semibold text-[#2F4A3D] hover:border-vert",
                      )}
                    >
                      {c ?? "Toutes"}
                    </button>
                  ))
                )}
              </div>
            )}
            <div className="flex items-center gap-2.5">
              {rechercheOuverte ? (
                <label className="flex min-h-11 w-[min(70vw,280px)] items-center gap-2 rounded-full border border-bordure px-4 focus-within:border-bleu-fonce">
                  <Search className="size-4 flex-none text-discret" aria-hidden="true" />
                  <span className="sr-only">Rechercher dans la galerie</span>
                  <input
                    autoFocus
                    type="search"
                    value={recherche}
                    onChange={(e) => setRecherche(e.target.value)}
                    onBlur={() => !recherche && setRechercheOuverte(false)}
                    placeholder="Rechercher…"
                    className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-discret"
                  />
                </label>
              ) : (
                <button
                  type="button"
                  aria-label="Rechercher dans la galerie"
                  onClick={() => setRechercheOuverte(true)}
                  className="inline-flex size-11 items-center justify-center rounded-full border border-bordure text-vert transition-colors hover:border-vert"
                >
                  <Search className="size-[18px]" />
                </button>
              )}
              <label className="relative inline-flex min-h-11 items-center rounded-full border border-bordure text-[15px] text-[#2F4A3D] focus-within:border-bleu-fonce max-sm:hidden">
                <span className="pl-[18px]">Trier :</span>
                <select
                  value={tri}
                  onChange={(e) => setTri(e.target.value as Tri)}
                  className="min-h-11 cursor-pointer appearance-none bg-transparent pl-1.5 pr-10 font-bold text-vert outline-none"
                >
                  <option value="recents">Plus récents</option>
                  <option value="anciens">Plus anciens</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-4 size-4" aria-hidden="true" />
              </label>
            </div>
          </div>
        </div>

        {/* À la une : les dernières photos */}
        {filtre !== "video" && !recherche && !categorie && !album && une.length >= 4 && premiere && (
          <section className="px-5 pb-8 pt-16 sm:px-10 sm:pt-[70px]">
            <div className="mx-auto flex max-w-[1200px] flex-col gap-[26px]">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-3">
                  <Surtitre>{albumUne && photosUne !== photos ? "Album à la une" : "À la une"}</Surtitre>
                  <h2 className="font-serif text-[36px] font-medium leading-[1.05] text-vert sm:text-[46px]">
                    {albumUne && photosUne !== photos ? albumUne.nom : premiere.titre}
                  </h2>
                  {albumUne && photosUne !== photos ? (
                    <span className="text-base text-[#4A6357]">
                      {[
                        formater(`${albumUne.date}T12:00:00Z`, { day: "numeric", month: "long", year: "numeric" }),
                        `${albumUne.photos} photo${albumUne.photos > 1 ? "s" : ""}`,
                        albumUne.videos ? `${albumUne.videos} vidéo${albumUne.videos > 1 ? "s" : ""}` : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  ) : (
                    premiere.created_at && (
                      <span className="text-base text-[#4A6357]">Ajoutée le {dateLongue(premiere.created_at).toLowerCase()}</span>
                    )
                  )}
                </div>
                {albumUne && photosUne !== photos ? (
                  <Bouton onClick={() => ouvrirAlbum(albumUne)}>Ouvrir l’album</Bouton>
                ) : (
                  <Bouton onClick={() => ouvrir(photos, premiere)}>Voir en grand</Bouton>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3.5 md:h-[574px] md:grid-cols-[1.5fr_1fr_1fr] md:grid-rows-2">
                {une.map((m, i) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => ouvrir(photosUne, m)}
                    aria-label={i === 3 && autres > 1 ? `Voir les ${autres} autres photos` : `Voir « ${m.titre} »`}
                    className={cn(
                      "group relative overflow-hidden",
                      i === 0 && "col-span-2 h-[300px] rounded-[26px] md:col-span-1 md:row-span-2 md:h-auto",
                      i === 1 && "h-[260px] rounded-[999px_999px_26px_26px] md:row-span-2 md:h-auto",
                      i >= 2 && "h-[260px] rounded-[26px] md:h-auto",
                      i === 2 && "max-md:hidden",
                    )}
                  >
                    <Vignette
                      media={m}
                      sizes="(min-width: 768px) 40vw, 50vw"
                      className={cn(
                        "transition-transform duration-500 group-hover:scale-[1.03]",
                        i === 3 && autres > 1 && "scale-[1.06] blur-[3px]",
                      )}
                    />
                    {i === 3 && autres > 1 && (
                      <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-vert-nuit/55 text-white">
                        <span className="font-serif text-[54px] leading-none">
                          {autres}
                          <span className="text-bleu-clair">+</span>
                        </span>
                        <span className="text-sm">autres photos</span>
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Toutes les photos et vidéos */}
        <section id="toutes-les-photos" className="scroll-mt-24 px-5 pb-24 pt-14 sm:px-10 sm:pb-[110px] sm:pt-[60px]">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-[26px]">
            <div className="flex flex-col gap-3">
              <Surtitre>{album ? "Album" : "Récemment ajoutées"}</Surtitre>
              <h2 className="font-serif text-[36px] font-medium leading-[1.05] text-vert sm:text-[44px]">
                {album ?? "Toutes les photos et vidéos"}
              </h2>
            </div>

            {chargement ? (
              <Message>Chargement de la galerie…</Message>
            ) : erreur ? (
              <Message>La galerie n’a pas pu être chargée. Réessayez dans un instant.</Message>
            ) : liste.length === 0 ? (
              <Message>
                {recherche
                  ? "Aucune photo ne correspond à votre recherche."
                  : filtre === "video"
                    ? "Aucune vidéo pour le moment."
                    : "Les premières photos arrivent bientôt."}
              </Message>
            ) : (
              <ul className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4">
                {liste.slice(0, visibles).map((m, i) => (
                  <li key={m.id} id={`media-${m.id}`} className="mb-4 break-inside-avoid">
                    <button
                      type="button"
                      onClick={() => ouvrir(liste, m)}
                      className={cn(
                        "group relative block w-full overflow-hidden rounded-[22px] bg-vert text-left text-white",
                        HAUTEURS[i % HAUTEURS.length],
                      )}
                    >
                      <Vignette
                        media={m}
                        sizes="(min-width: 1280px) 300px, (min-width: 640px) 50vw, 100vw"
                        className="transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                      {m.type === "video" && (
                        <span className="absolute left-1/2 top-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-vert">
                          <Play className="ml-0.5 size-6 fill-current" aria-hidden="true" />
                        </span>
                      )}
                      {m.type === "video" && dureeVideo(m.duree) && (
                        <span className="absolute right-3.5 top-3.5 rounded-full bg-[rgba(8,48,31,.82)] px-2.5 py-1 text-xs font-bold">
                          {dureeVideo(m.duree)}
                        </span>
                      )}
                      <span className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 bg-[linear-gradient(180deg,rgba(8,48,31,0),rgba(8,48,31,.92)_60%)] px-[18px] pb-4 pt-10">
                        <span className="text-xs font-bold uppercase tracking-[.1em] opacity-85">
                          {m.categorie || (m.type === "video" ? "Vidéo" : "Photo")}
                        </span>
                        <span className="line-clamp-2 font-serif text-[19px] leading-[1.2]">{m.titre}</span>
                        {dateMedia(m) && <span className="text-[13px] text-menthe">{dateCourte(`${dateMedia(m)}T12:00:00Z`)}</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {liste.length > visibles && (
              <div className="mt-1.5 flex justify-center">
                <Bouton variante="contour" className="min-h-[54px] px-[30px]" onClick={() => setVisibles((v) => v + PAR_PAGE)}>
                  Charger plus de photos
                </Bouton>
              </div>
            )}
            <NoteExemple visible={exemple} />
          </div>
        </section>

        {/* Albums, par événement */}
        {!chargement && albums.length > 0 && (
          <section className="bg-[#F3F7F4] px-5 py-20 sm:px-10 sm:py-24">
            <div className="mx-auto flex max-w-[1200px] flex-col gap-[26px]">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-3">
                  <Surtitre>Par événement</Surtitre>
                  <h2 className="font-serif text-[36px] font-medium leading-[1.05] text-vert sm:text-[44px]">Les albums</h2>
                </div>
                {albums.length > 4 && (
                  <Bouton variante="contour" onClick={() => setTousLesAlbums((t) => !t)}>
                    {tousLesAlbums ? "Voir moins d’albums" : `Voir les ${albums.length} albums`}
                  </Bouton>
                )}
              </div>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5">
                {albumsAffiches.map((a) => (
                  <li key={a.nom}>
                    <button type="button" onClick={() => ouvrirAlbum(a)} className="group flex w-full flex-col gap-3 text-left">
                      <span className="relative block aspect-[4/3] overflow-hidden rounded-[22px] bg-vert">
                        <Vignette media={a.couverture} sizes="(min-width: 1024px) 280px, 50vw" className="transition-transform duration-500 group-hover:scale-[1.04]" />
                        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-vert">
                          {[a.photos ? `${a.photos} photo${a.photos > 1 ? "s" : ""}` : "", a.videos ? `${a.videos} vidéo${a.videos > 1 ? "s" : ""}` : ""]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                      <span className="flex flex-col gap-0.5 px-1">
                        <span className="font-serif text-[21px] leading-[1.2] text-encre group-hover:text-vert">{a.nom}</span>
                        {a.date && <span className="text-[13px] text-gris">{dateCourte(`${a.date}T12:00:00Z`)}</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </main>
      <Footer />

      <Visionneuse medias={parcours} index={ouvert} onChanger={setOuvert} onFermer={fermer} onPartager={partager} />
    </div>
  )
}
