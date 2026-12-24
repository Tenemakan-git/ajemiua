"use client"

import { api } from "@/lib/api"
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react"
import { Eye, EyeOff, Film, Globe, ImageIcon, Images, Play, Star, Trash2, X } from "lucide-react"
import { ConfirmationSuppression, DeclencheurNouveau, useActionContenu, useSuppression } from "@/components/back-office/contenus/actions"
import { formatTaille } from "@/components/back-office/contenus/fichiers"
import { EtatListe, VideCompact, PageContenus } from "@/components/back-office/contenus/mise-en-page"
import { EtiquetteStatut } from "@/components/back-office/contenus/statut"
import { CATEGORIES_GALERIE, dureeVideo, lireDureeVideo, sourceMedia } from "@/components/galerie/outils"
import { jourISO } from "@/lib/dates"
import {
  Bouton,
  BoutonIcone,
  Carte,
  Champ,
  CLASSE_SAISIE,
  CLASSE_ZONE_TEXTE,
  Coche,
  Interrupteur,
  Jauge,
  LienBouton,
  Onglets,
  PanneauFormulaire,
  Vide,
  ZoneDepot,
} from "@/components/back-office/ui"
import { useChargement } from "@/hooks/use-chargement"
import { usePermissions } from "@/hooks/use-permissions"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import type { GalerieMedia } from "@/types"

type Onglet = "tout" | "photo" | "video" | "masque"
type Tri = "recent" | "ancien"
const TITRE_MAX = 120

const estMasque = (m: GalerieMedia) => m.is_active === false
const typeFichier = (f: File): "photo" | "video" | null =>
  f.type.startsWith("image/") ? "photo" : f.type.startsWith("video/") ? "video" : null

/* ------------------------------------------------------------------ envoi */

function EnvoiMedias({ refTitre, onEnvoye }: { refTitre: RefObject<HTMLInputElement>; onEnvoye: () => void }) {
  const { toast } = useToast()
  const [fichiers, setFichiers] = useState<File[]>([])
  const [titre, setTitre] = useState("")
  const [description, setDescription] = useState("")
  const [categorie, setCategorie] = useState("")
  const [date, setDate] = useState(() => jourISO(new Date()))
  const [erreurs, setErreurs] = useState<{ titre?: string; fichiers?: string }>({})
  const [progression, setProgression] = useState<{ fait: number; total: number } | null>(null)
  const enCours = progression !== null

  const ajouter = (choisis: File[]) => {
    const valides = choisis.filter((f) => typeFichier(f))
    setErreurs((e) => ({ ...e, fichiers: valides.length < choisis.length ? "Seules les photos et les vidéos sont acceptées." : undefined }))
    setFichiers((p) => [...p, ...valides])
  }

  const envoyer = async () => {
    const e: typeof erreurs = {}
    if (!titre.trim()) e.titre = "Le titre est requis."
    else if (titre.trim().length > TITRE_MAX) e.titre = `${TITRE_MAX} caractères maximum.`
    if (!fichiers.length) e.fichiers = "Choisis au moins une photo ou une vidéo."
    setErreurs(e)
    if (Object.keys(e).length) return

    const echecs: File[] = []
    let message = ""
    setProgression({ fait: 0, total: fichiers.length })
    for (const [i, f] of fichiers.entries()) {
      const type = typeFichier(f) ?? "photo"
      const fd = new FormData()
      fd.append("titre", titre.trim())
      fd.append("type", type)
      if (description.trim()) fd.append("description", description.trim())
      // Un envoi groupé forme un album, au nom du titre commun
      fd.append("album", titre.trim())
      if (categorie) fd.append("categorie", categorie)
      if (date) fd.append("date_prise", date)
      if (type === "video") {
        const duree = await lireDureeVideo(f)
        if (duree !== null) fd.append("duree", String(duree))
      }
      fd.append(type === "photo" ? "image" : "video", f)
      try {
        await api.galerie.creer(fd)
      } catch (err) {
        echecs.push(f)
        message = err instanceof Error ? err.message : "Erreur lors de l'envoi"
      }
      setProgression({ fait: i + 1, total: fichiers.length })
    }
    setProgression(null)
    const reussis = fichiers.length - echecs.length
    if (reussis) toast({ title: `${reussis} média${reussis > 1 ? "s" : ""} ajouté${reussis > 1 ? "s" : ""} à la galerie` })
    if (echecs.length)
      toast({
        title: `${echecs.length} fichier${echecs.length > 1 ? "s" : ""} non envoyé${echecs.length > 1 ? "s" : ""}`,
        description: message,
        variant: "destructive",
      })
    setFichiers(echecs)
    if (!echecs.length) {
      setTitre("")
      setDescription("")
    }
    if (reussis) onEnvoye()
  }

  return (
    <Carte className="flex scroll-mt-24 flex-wrap items-stretch gap-[18px] p-4 sm:p-[22px]" id="ajout-medias">
      <div className="flex min-w-0 flex-[2_1_360px] flex-col gap-3">
        <ZoneDepot
          multiple
          accept="image/*,video/*"
          onFichiers={ajouter}
          titre="Glisse ici les photos et vidéos de l'événement"
          aide="JPG, PNG, WebP, MP4 · 20 Mo maximum par fichier"
          className="flex-1"
        />
        {fichiers.length > 0 && (
          <ul aria-label="Fichiers à envoyer" className="flex flex-wrap gap-2">
            {fichiers.map((f, i) => {
              const Icone = typeFichier(f) === "video" ? Film : ImageIcon
              return (
                <li
                  key={`${f.name}-${i}`}
                  className="flex min-w-0 max-w-full items-center gap-2 rounded-full border border-trait bg-white py-1 pl-3 pr-1 text-[13px]"
                >
                  <Icone className="size-4 flex-none text-bleu-fonce" strokeWidth={1.8} aria-hidden="true" />
                  <span className="min-w-0 truncate font-semibold text-encre">{f.name}</span>
                  <span className="flex-none text-gris">{formatTaille(f.size)}</span>
                  <BoutonIcone
                    icone={X}
                    label={`Retirer ${f.name}`}
                    className="size-8"
                    disabled={enCours}
                    onClick={() => setFichiers((p) => p.filter((_, j) => j !== i))}
                  />
                </li>
              )
            })}
          </ul>
        )}
        {erreurs.fichiers && <span className="text-[13px] font-medium text-[#9A2D1F]">{erreurs.fichiers}</span>}
      </div>

      <form
        noValidate
        className="flex min-w-0 flex-[1_1_260px] flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          envoyer()
        }}
      >
        <Champ label="Titre commun" requis erreur={erreurs.titre} aide="Donné à chaque fichier, et nom de l'album sur le site.">
          {(id) => (
            <input id={id} ref={refTitre} className={CLASSE_SAISIE} value={titre} onChange={(e) => setTitre(e.target.value)} disabled={enCours} />
          )}
        </Champ>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-3">
          <Champ label="Catégorie">
            {(id) => (
              <select id={id} className={CLASSE_SAISIE} value={categorie} onChange={(e) => setCategorie(e.target.value)} disabled={enCours}>
                <option value="">Aucune</option>
                {CATEGORIES_GALERIE.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            )}
          </Champ>
          <Champ label="Date">
            {(id) => <input id={id} type="date" className={CLASSE_SAISIE} value={date} onChange={(e) => setDate(e.target.value)} disabled={enCours} />}
          </Champ>
        </div>
        <Champ label="Description">
          {(id) => (
            <textarea
              id={id}
              className={cn(CLASSE_ZONE_TEXTE, "min-h-[64px]")}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={enCours}
            />
          )}
        </Champ>
        {progression && (
          <div className="flex flex-col gap-2 text-[13px] text-gris" aria-live="polite">
            <span className="flex justify-between">
              <b className="text-encre">
                Envoi : {progression.fait} sur {progression.total}
              </b>
              {Math.round((progression.fait / progression.total) * 100)} %
            </span>
            <Jauge valeur={progression.fait} max={progression.total} className="[&>span]:max-w-none" />
          </div>
        )}
        <Bouton type="submit" taille="sm" className="mt-auto" disabled={enCours || fichiers.length === 0}>
          {enCours
            ? "Envoi en cours…"
            : fichiers.length
              ? `Envoyer ${fichiers.length} fichier${fichiers.length > 1 ? "s" : ""}`
              : "Envoyer"}
        </Bouton>
      </form>
    </Carte>
  )
}

/* ------------------------------------------------------------------ modification */

function PanneauMedia({
  media,
  onFermer,
  onEnregistre,
  onSupprimer,
}: {
  media: GalerieMedia | null
  onFermer: () => void
  onEnregistre: () => void
  onSupprimer: (m: GalerieMedia) => void
}) {
  const { can } = usePermissions()
  const { enCours, executer } = useActionContenu()
  const [titre, setTitre] = useState("")
  const [description, setDescription] = useState("")
  const [visible, setVisible] = useState(true)
  const [categorie, setCategorie] = useState("")
  const [album, setAlbum] = useState("")
  const [date, setDate] = useState("")
  const [aLaUne, setALaUne] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const modifiable = can("galerie:update")

  useEffect(() => {
    if (!media) return
    setTitre(media.titre ?? "")
    setDescription(media.description ?? "")
    setVisible(!estMasque(media))
    setCategorie(media.categorie ?? "")
    setAlbum(media.album ?? "")
    setDate(media.date_prise ?? "")
    setALaUne(!!media.a_la_une)
    setErreur(null)
  }, [media])

  const enregistrer = async () => {
    if (!media || !modifiable) return
    if (!titre.trim()) return setErreur("Le titre est requis.")
    if (titre.trim().length > TITRE_MAX) return setErreur(`${TITRE_MAX} caractères maximum.`)
    const fd = new FormData()
    fd.append("titre", titre.trim())
    fd.append("description", description.trim())
    fd.append("is_active", String(visible))
    fd.append("categorie", categorie)
    fd.append("album", album.trim())
    fd.append("date_prise", date)
    fd.append("a_la_une", String(aLaUne))
    const r = await executer(() => api.galerie.modifier(media.id, fd), "Média enregistré")
    if (r.ok) onEnregistre()
  }

  const src = media ? sourceMedia(media) : null

  return (
    <PanneauFormulaire
      ouvert={!!media}
      onOuvertChange={(o) => !o && onFermer()}
      titre={modifiable ? "Modifier le média" : "Média"}
      description={media?.type === "video" ? "Vidéo de la galerie" : "Photo de la galerie"}
      onSubmit={enregistrer}
      pied={
        <>
          {media && can("galerie:delete") && (
            <Bouton
              variante="discret"
              taille="sm"
              className="mr-auto text-[#9A2D1F] hover:border-[#9A2D1F]"
              onClick={() => onSupprimer(media)}
              disabled={enCours}
            >
              Supprimer
            </Bouton>
          )}
          <Bouton variante="discret" taille="sm" onClick={onFermer}>
            {modifiable ? "Annuler" : "Fermer"}
          </Bouton>
          {modifiable && (
            <Bouton type="submit" taille="sm" disabled={enCours}>
              {enCours ? "Envoi…" : "Enregistrer"}
            </Bouton>
          )}
        </>
      }
    >
      {media && src && (
        <div className="overflow-hidden rounded-2xl bg-encre">
          {media.type === "video" ? (
            <video src={src} controls preload="metadata" className="max-h-[50vh] w-full" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt={media.titre} className="max-h-[50vh] w-full object-contain" />
          )}
        </div>
      )}
      <fieldset disabled={!modifiable} className="flex min-w-0 flex-col gap-5">
        <Champ label="Titre" requis erreur={erreur}>
          {(id) => <input id={id} className={CLASSE_SAISIE} value={titre} onChange={(e) => setTitre(e.target.value)} />}
        </Champ>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-4">
          <Champ label="Album" aide="Même nom = même album sur le site.">
            {(id) => <input id={id} className={CLASSE_SAISIE} value={album} maxLength={120} onChange={(e) => setAlbum(e.target.value)} />}
          </Champ>
          <Champ label="Catégorie">
            {(id) => (
              <select id={id} className={CLASSE_SAISIE} value={categorie} onChange={(e) => setCategorie(e.target.value)}>
                <option value="">Aucune</option>
                {[...CATEGORIES_GALERIE, ...(categorie && !CATEGORIES_GALERIE.includes(categorie) ? [categorie] : [])].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            )}
          </Champ>
          <Champ label="Date">
            {(id) => <input id={id} type="date" className={CLASSE_SAISIE} value={date} onChange={(e) => setDate(e.target.value)} />}
          </Champ>
        </div>
        <Champ label="Description">
          {(id) => (
            <textarea id={id} className={cn(CLASSE_ZONE_TEXTE, "min-h-[80px]")} value={description} onChange={(e) => setDescription(e.target.value)} />
          )}
        </Champ>
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-trait bg-white px-4 py-3">
          <span className="flex flex-col gap-0.5">
            <b className="text-sm text-encre">À la une</b>
            <span className="text-[13px] text-gris">Son album s&apos;affiche en grand en haut de la galerie publique.</span>
          </span>
          <Interrupteur actif={aLaUne} onChange={setALaUne} label="À la une" disabled={!modifiable} />
        </div>
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-trait bg-white px-4 py-3">
          <span className="flex flex-col gap-0.5">
            <b className="text-sm text-encre">Visible sur le site</b>
            <span className="text-[13px] text-gris">Une fois masqué, le média reste ici mais disparaît de la galerie publique.</span>
          </span>
          <Interrupteur actif={visible} onChange={setVisible} label="Visible sur le site" disabled={!modifiable} />
        </div>
      </fieldset>
    </PanneauFormulaire>
  )
}

/* ------------------------------------------------------------------ page */

export default function PageGalerie() {
  const { can } = usePermissions()
  const lecture = can("galerie:read")
  const { donnees, chargement, erreur, recharger } = useChargement<GalerieMedia[]>(
    () => (lecture ? api.galerie.lister() : Promise.resolve([])),
    [],
    [lecture],
  )
  const { enCours, executer } = useActionContenu()
  const [onglet, setOnglet] = useState<Onglet>("tout")
  const [tri, setTri] = useState<Tri>("recent")
  const [choisis, setChoisis] = useState<Set<number>>(new Set())
  const [ouvertId, setOuvertId] = useState<number | null>(null)
  const refTitre = useRef<HTMLInputElement>(null)

  const ouvert = donnees.find((m) => m.id === ouvertId) ?? null
  const selectionnable = can("galerie:update") || can("galerie:delete")

  const compte = {
    tout: donnees.length,
    photo: donnees.filter((m) => m.type === "photo").length,
    video: donnees.filter((m) => m.type === "video").length,
    masque: donnees.filter(estMasque).length,
  }
  const visibles = useMemo(() => {
    const liste = donnees.filter((m) =>
      onglet === "tout" ? true : onglet === "masque" ? estMasque(m) : m.type === onglet,
    )
    const sens = tri === "recent" ? -1 : 1
    return liste.sort((a, b) => sens * ((a.created_at || "").localeCompare(b.created_at || "") || a.id - b.id))
  }, [donnees, onglet, tri])

  // la sélection ne garde que les médias encore présents
  const selection = donnees.filter((m) => choisis.has(m.id))
  const basculer = (id: number, oui: boolean) =>
    setChoisis((p) => {
      const n = new Set(p)
      if (oui) n.add(id)
      else n.delete(id)
      return n
    })

  const changerVisibilite = async (liste: GalerieMedia[], visible: boolean) => {
    const cibles = liste.filter((m) => estMasque(m) === visible)
    if (!cibles.length) return
    const r = await executer(
      () =>
        Promise.all(
          cibles.map((m) => {
            const fd = new FormData()
            fd.append("is_active", String(visible))
            return api.galerie.modifier(m.id, fd)
          }),
        ),
      `${cibles.length} média${cibles.length > 1 ? "s" : ""} ${visible ? "affiché" : "masqué"}${cibles.length > 1 ? "s" : ""}`,
    )
    if (r.ok) setChoisis(new Set())
    recharger()
  }

  /** « Mettre à la une » : la sélection devient la seule mise en avant */
  const mettreALaUne = async (liste: GalerieMedia[]) => {
    const ids = new Set(liste.map((m) => m.id))
    const changes = donnees.filter((m) => !!m.a_la_une !== ids.has(m.id))
    const r = await executer(
      () =>
        Promise.all(
          changes.map((m) => {
            const fd = new FormData()
            fd.append("a_la_une", String(ids.has(m.id)))
            return api.galerie.modifier(m.id, fd)
          }),
        ),
      liste.length > 1 ? `${liste.length} médias mis à la une` : "Média mis à la une",
    )
    if (r.ok) setChoisis(new Set())
    recharger()
  }

  const suppression = useSuppression<GalerieMedia>({
    supprimer: (cibles) => Promise.all(cibles.map((m) => api.galerie.supprimer(m.id))),
    succes: (n) => `${n} média${n > 1 ? "s" : ""} supprimé${n > 1 ? "s" : ""}`,
    apres: () => {
      setChoisis(new Set())
      setOuvertId(null)
      recharger()
    },
  })

  const versAjout = useCallback(() => {
    document.getElementById("ajout-medias")?.scrollIntoView({ behavior: "smooth", block: "start" })
    refTitre.current?.focus({ preventScroll: true })
  }, [])

  return (
    <PageContenus
      codeLecture="galerie:read"
      titre="Galerie"
      sousTitre="Les photos visibles apparaissent tout de suite sur le site. Masque celles qui ne doivent pas être publiques."
      actions={
        <LienBouton href="/galerie" variante="discret" taille="sm">
          <Globe className="size-[17px]" strokeWidth={1.9} aria-hidden="true" />
          Voir la galerie publique
        </LienBouton>
      }
    >
      {can("galerie:create") && (
        <>
          <DeclencheurNouveau onDeclencher={versAjout} />
          <EnvoiMedias refTitre={refTitre} onEnvoye={recharger} />
        </>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Onglets<Onglet>
          label="Filtrer les médias"
          actif={onglet}
          onChange={setOnglet}
          onglets={[
            { cle: "tout", label: "Tout", nombre: compte.tout },
            { cle: "photo", label: "Photos", nombre: compte.photo },
            { cle: "video", label: "Vidéos", nombre: compte.video },
            { cle: "masque", label: "Masquées", nombre: compte.masque },
          ]}
        />
        <select
          aria-label="Trier"
          value={tri}
          onChange={(e) => setTri(e.target.value as Tri)}
          className={cn(CLASSE_SAISIE, "min-h-11 w-auto rounded-full sm:ml-auto")}
        >
          <option value="recent">Plus récentes</option>
          <option value="ancien">Plus anciennes</option>
        </select>
      </div>

      {selection.length > 0 && (
        <div
          role="region"
          aria-label="Actions sur la sélection"
          className="flex flex-wrap items-center gap-3 rounded-[18px] bg-vert px-4 py-3 text-sm font-semibold text-white"
        >
          {selection.length} élément{selection.length > 1 ? "s" : ""} sélectionné{selection.length > 1 ? "s" : ""}
          <span className="flex flex-wrap gap-2 sm:ml-auto">
            {can("galerie:update") && selection.some((m) => !estMasque(m)) && (
              <Bouton variante="contourClair" taille="sm" className="min-h-10 px-4" disabled={enCours} onClick={() => changerVisibilite(selection, false)}>
                <EyeOff className="size-4" strokeWidth={1.9} aria-hidden="true" />
                Masquer
              </Bouton>
            )}
            {can("galerie:update") && selection.some(estMasque) && (
              <Bouton variante="contourClair" taille="sm" className="min-h-10 px-4" disabled={enCours} onClick={() => changerVisibilite(selection, true)}>
                <Eye className="size-4" strokeWidth={1.9} aria-hidden="true" />
                Afficher
              </Bouton>
            )}
            {can("galerie:update") && (
              <Bouton variante="contourClair" taille="sm" className="min-h-10 px-4" disabled={enCours} onClick={() => mettreALaUne(selection)}>
                <Star className="size-4" strokeWidth={1.9} aria-hidden="true" />
                Mettre à la une
              </Bouton>
            )}
            {can("galerie:delete") && (
              <Bouton
                variante="blanc"
                taille="sm"
                className="min-h-10 px-4 text-[#9A2D1F] hover:bg-[#FBE7E4]"
                onClick={() => suppression.demander(selection)}
              >
                <Trash2 className="size-4" strokeWidth={1.9} aria-hidden="true" />
                Supprimer
              </Bouton>
            )}
            <Bouton variante="contourClair" taille="sm" className="min-h-10 px-4" onClick={() => setChoisis(new Set())}>
              Désélectionner
            </Bouton>
          </span>
        </div>
      )}

      <EtatListe
        chargement={chargement}
        erreur={erreur}
        onReessayer={recharger}
        estVide={visibles.length === 0}
        lignes={3}
        vide={
          donnees.length === 0 ? (
            <Vide icone={Images} titre="La galerie est vide" texte="Les photos et vidéos envoyées apparaîtront ici." />
          ) : (
            <VideCompact icone={Images}>Aucun média dans cette catégorie.</VideCompact>
          )
        }
      >
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
          {visibles.map((m) => {
            const src = sourceMedia(m)
            const masque = estMasque(m)
            const coche = choisis.has(m.id)
            return (
              <li
                key={m.id}
                className={cn(
                  "relative aspect-square overflow-hidden rounded-2xl bg-[#E9F1EC]",
                  coche && "outline outline-[3px] -outline-offset-[3px] outline-bleu",
                )}
              >
                <button
                  type="button"
                  onClick={() => setOuvertId(m.id)}
                  aria-label={`${can("galerie:update") ? "Modifier" : "Voir"} « ${m.titre} »${masque ? " (masqué)" : ""}`}
                  title={m.titre}
                  className="block size-full focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-bleu"
                >
                  {src &&
                    (m.type === "video" ? (
                      <video
                        src={src}
                        preload="metadata"
                        muted
                        playsInline
                        aria-hidden="true"
                        tabIndex={-1}
                        className={cn("pointer-events-none size-full object-cover", masque && "opacity-45")}
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={src} alt="" loading="lazy" className={cn("size-full object-cover", masque && "opacity-45")} />
                    ))}
                </button>
                {selectionnable && (
                  <span className="absolute left-2 top-2 rounded-lg bg-white/85 p-1.5">
                    <Coche coche={coche} onChange={(v) => basculer(m.id, v)} label={`Sélectionner « ${m.titre} »`} />
                  </span>
                )}
                {m.type === "video" && (
                  <span className="pointer-events-none absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[rgba(8,48,31,.82)] px-2.5 py-1 text-xs font-bold text-white">
                    <Play className="size-3" strokeWidth={2.4} aria-hidden="true" />
                    {dureeVideo(m.duree) ?? "Vidéo"}
                  </span>
                )}
                {m.a_la_une && (
                  <span className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex size-7 items-center justify-center rounded-full bg-white/90 text-[#B8893B]" title="À la une">
                    <Star className="size-4 fill-current" aria-hidden="true" />
                  </span>
                )}
                {masque && <EtiquetteStatut statut="masque" className="pointer-events-none absolute bottom-2.5 left-2.5" />}
              </li>
            )
          })}
        </ul>
      </EtatListe>

      <PanneauMedia
        media={ouvert}
        onFermer={() => setOuvertId(null)}
        onSupprimer={suppression.demander}
        onEnregistre={() => {
          setOuvertId(null)
          recharger()
        }}
      />

      <ConfirmationSuppression
        {...suppression.proprietes}
        titre={
          suppression.cibles.length > 1
            ? `Supprimer ${suppression.cibles.length} médias ?`
            : `Supprimer « ${suppression.cibles[0]?.titre ?? ""} » ?`
        }
        description="Les fichiers seront supprimés définitivement. Pour les retirer du site sans les perdre, masque-les."
      />
    </PageContenus>
  )
}
