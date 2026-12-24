"use client"

import { api, urlMedia } from "@/lib/api"
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ChevronDown, Download, Loader2, Search } from "lucide-react"
import { Bouton, FilAriane, Message, NoteExemple, Pastille, Surtitre } from "@/components/site/elements"
import { useDonnees } from "@/hooks/use-donnees"
import { useToast } from "@/hooks/use-toast"
import { RESSOURCES_EXEMPLE } from "@/lib/exemples"
import { CATEGORIES, chargerRessources, nomCategorie, type Categorie } from "@/lib/ressources"
import { cn } from "@/lib/utils"
import type { RessourceIslamique } from "@/types"

type Tri = "avant" | "telecharges" | "recents" | "alpha"
type Format = RessourceIslamique["type"]
const FORMATS: { cle: Format; nom: string }[] = [
  { cle: "pdf", nom: "PDF" },
  { cle: "video", nom: "Vidéo" },
  { cle: "audio", nom: "Audio" },
  { cle: "article", nom: "Article" },
]
const PAR_PAGE = 6

/** Une couverture par livre, toujours la même pour un même livre */
const COUVERTURES = [
  { fond: "#0B4A31", texte: "#B8893B" },
  { fond: "#7A2E22", texte: "#E2C27A" },
  { fond: "#1A8CC8", texte: "#FFFFFF" },
  { fond: "#2B3A33", texte: "#B8893B" },
  { fond: "#F4EBDA", texte: "#5A3F12" },
  { fond: "#14533A", texte: "#E2C27A" },
  { fond: "#5A3F12", texte: "#F4EBDA" },
]
const couverture = (id: number) => COUVERTURES[Math.abs(id) % COUVERTURES.length]
const HAUTEURS = [230, 210, 250, 225, 205, 240, 220]

const THEMES: { cle: Categorie; detail: string; style: string; arabe: string; pastille: string; sous: string }[] = [
  { cle: "coran", detail: "Lecture, mémorisation et tafsir", style: "bg-vert text-white", arabe: "text-white/90", pastille: "bg-white/20", sous: "text-white" },
  { cle: "tajwid", detail: "Règles de récitation, leçon par leçon", style: "bg-bleu-fonce text-white", arabe: "text-white/90", pastille: "bg-vert-nuit/45", sous: "text-white" },
  { cle: "fiqh", detail: "Prière, purification, jeûne, zakat", style: "border border-bordure bg-white text-vert", arabe: "text-bleu-fonce", pastille: "bg-[#EEF5F1]", sous: "text-[#5E7A6B]" },
  { cle: "aqida", detail: "Les fondements de la croyance", style: "border border-bordure bg-white text-vert", arabe: "text-bleu-fonce", pastille: "bg-[#EEF5F1]", sous: "text-[#5E7A6B]" },
  { cle: "hadith", detail: "Recueils et commentaires", style: "border border-bordure bg-white text-vert", arabe: "text-bleu-fonce", pastille: "bg-[#EEF5F1]", sous: "text-[#5E7A6B]" },
  { cle: "general", detail: "Vie étudiante, éthique, histoire", style: "bg-[#F4EBDA] text-[#5A3F12]", arabe: "text-or", pastille: "bg-or/20", sous: "text-[#7A5A22]" },
]

const normaliser = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`

export function Bibliotheque() {
  const { donnees, chargement, erreur, exemple } = useDonnees(chargerRessources, RESSOURCES_EXEMPLE)
  const { toast } = useToast()
  const router = useRouter()
  const chemin = usePathname()
  const params = useSearchParams()

  const categorieUrl = params.get("categorie")
  const categorie = categorieUrl && categorieUrl in CATEGORIES ? (categorieUrl as Categorie) : null
  const [saisie, setSaisie] = useState(params.get("q") ?? "")
  const [recherche, setRecherche] = useState(params.get("q") ?? "")
  const [tri, setTri] = useState<Tri>("avant")
  const [format, setFormat] = useState<Format | null>(null)
  // Compteurs mis à jour tout de suite après un téléchargement
  const [comptes, setComptes] = useState<Record<number, number>>({})
  const [visibles, setVisibles] = useState(PAR_PAGE)
  const [ouverture, setOuverture] = useState<number | null>(null)
  const catalogue = useRef<HTMLDivElement>(null)

  useEffect(() => setVisibles(PAR_PAGE), [categorie, format, recherche, tri])
  const formats = FORMATS.filter((f) => donnees.some((r) => r.type === f.cle))
  const telechargements = (r: RessourceIslamique) => comptes[r.id] ?? r.telechargements ?? 0

  const nombreParCategorie = useMemo(() => {
    const n: Partial<Record<Categorie, number>> = {}
    for (const r of donnees) {
      const c = r.categorie ?? "general"
      n[c] = (n[c] ?? 0) + 1
    }
    return n
  }, [donnees])

  const liste = useMemo(() => {
    const q = normaliser(recherche.trim())
    const res = donnees.filter((r) => {
      if (categorie && (r.categorie ?? "general") !== categorie) return false
      if (format && r.type !== format) return false
      if (q && !normaliser([r.titre, r.description, r.auteur_nom, nomCategorie(r.categorie)].filter(Boolean).join(" ")).includes(q))
        return false
      return true
    })
    if (tri === "recents") return [...res].sort((a, b) => (b.date_publication || b.created_at || "").localeCompare(a.date_publication || a.created_at || "") || b.id - a.id)
    if (tri === "alpha") return [...res].sort((a, b) => a.titre.localeCompare(b.titre, "fr"))
    if (tri === "telecharges") return [...res].sort((a, b) => (b.telechargements ?? 0) - (a.telechargements ?? 0) || b.id - a.id)
    return res // ordre de chargerRessources : mises en avant par le bureau, puis les plus récentes
  }, [donnees, categorie, format, recherche, tri])

  const etagere = donnees.slice(0, 7)

  const allerAuCatalogue = () => catalogue.current?.scrollIntoView({ behavior: "smooth", block: "start" })

  const choisirCategorie = (c: Categorie | null, defiler = false) => {
    const p = new URLSearchParams(params.toString())
    if (c) p.set("categorie", c)
    else p.delete("categorie")
    const requete = p.toString()
    router.replace(requete ? `${chemin}?${requete}` : chemin, { scroll: false })
    if (defiler) allerAuCatalogue()
  }

  const chercher = (e: FormEvent) => {
    e.preventDefault()
    setRecherche(saisie)
    allerAuCatalogue()
  }

  /** La liste ne contient pas les fichiers : on lit le détail, puis on ouvre le premier PDF */
  const ouvrir = async (r: RessourceIslamique) => {
    // fenêtre ouverte tout de suite, sinon le navigateur la bloque après l'attente
    const fenetre = window.open("", "_blank")
    setOuverture(r.id)
    try {
      const detail = r.files?.length || r.fichier ? r : await api.ressources.detailPublic(r.id)
      const fichier = detail.files?.find((f) => f.fichier)?.fichier || detail.fichier
      const adresse = fichier ? urlMedia(fichier) : detail.url
      if (!adresse) throw new Error("Aucun fichier")
      if (fenetre) fenetre.location.href = adresse
      else window.location.href = adresse
      if (r.id > 0)
        api.ressources.compterTelechargement(r.id).then(
          ({ telechargements: n }) => setComptes((c) => ({ ...c, [r.id]: n })),
          () => undefined, // le compteur ne doit jamais bloquer le téléchargement
        )
    } catch {
      fenetre?.close()
      toast({ title: "Fichier indisponible", description: "Ce document n’a pas pu être ouvert.", variant: "destructive" })
    } finally {
      setOuverture(null)
    }
  }

  return (
    <>
      {/* Titre et recherche */}
      <section className="px-5 pb-9 pt-10 sm:px-10 sm:pt-14">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-end justify-between gap-7">
          <div className="flex flex-col gap-3">
            <FilAriane page="Ressources" />
            <h1 className="font-serif text-[40px] font-medium leading-[1.05] text-vert sm:text-[52px]">Ressources islamiques</h1>
            <p className="text-[17px] leading-[1.6] text-[#4A6357]">Livres et fiches de révision en PDF, à télécharger gratuitement.</p>
          </div>
          <form
            role="search"
            onSubmit={chercher}
            className="flex min-h-[60px] w-full flex-[0_1_520px] items-center gap-3 rounded-full border border-bordure bg-white py-1.5 pl-[22px] pr-1.5 shadow-[0_10px_30px_rgba(11,74,49,.08)] focus-within:border-bleu-fonce"
          >
            <Search className="size-5 flex-none text-[#5E7A6B]" aria-hidden="true" />
            <label htmlFor="recherche-ressource" className="sr-only">
              Rechercher une ressource
            </label>
            <input
              id="recherche-ressource"
              type="search"
              value={saisie}
              onChange={(e) => {
                setSaisie(e.target.value)
                if (!e.target.value) setRecherche("")
              }}
              placeholder="Un titre, un thème, un auteur…"
              className="min-w-0 flex-1 bg-transparent text-base text-encre outline-none placeholder:text-discret"
            />
            <Bouton type="submit" taille="sm" className="min-h-12 px-6 max-sm:px-4">
              Rechercher
            </Bouton>
          </form>
        </div>
      </section>

      {/* Thèmes */}
      <section className="mx-auto grid max-w-[1280px] grid-cols-[repeat(auto-fit,minmax(min(100%,360px),1fr))] gap-[18px] px-5 sm:px-10">
        {THEMES.map((t) => {
          const { nom, arabe } = CATEGORIES[t.cle]
          const n = nombreParCategorie[t.cle] ?? 0
          return (
            <button
              key={t.cle}
              type="button"
              aria-pressed={categorie === t.cle}
              onClick={() => choisirCategorie(categorie === t.cle ? null : t.cle, true)}
              className={cn(
                "relative flex min-h-[210px] flex-col justify-between gap-[30px] overflow-hidden rounded-3xl p-7 text-left transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-carte",
                t.style,
                categorie === t.cle && "ring-4 ring-bleu-clair ring-offset-2",
              )}
            >
              <span
                lang="ar"
                dir="rtl"
                aria-hidden="true"
                className={cn("absolute -bottom-[34px] -right-1.5 font-arabic text-[130px] leading-none opacity-[.07]", t.arabe)}
              >
                {arabe}
              </span>
              <span className="flex items-start justify-between gap-3">
                <span lang="ar" dir="rtl" className={cn("font-arabic text-[34px] leading-none", t.arabe)}>
                  {arabe}
                </span>
                <span className={cn("rounded-full px-3 py-1.5 text-[13px] font-bold", t.pastille)}>{pluriel(n, "ressource")}</span>
              </span>
              <span className="relative flex flex-col gap-1.5">
                <span className="font-serif text-[32px] font-medium leading-[1.05]">{nom}</span>
                <span className={cn("text-[15px]", t.sous)}>{t.detail}</span>
              </span>
            </button>
          )
        })}
      </section>

      {/* Étagère */}
      {etagere.length > 0 && (
        <section className="px-5 pt-20 sm:px-10 sm:pt-[110px]">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-[26px]">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-3">
                <Surtitre>Livres et supports PDF</Surtitre>
                <h2 className="font-serif text-[36px] font-medium leading-[1.05] text-vert sm:text-[44px]">L’étagère du moment</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  choisirCategorie(null)
                  allerAuCatalogue()
                }}
                className="border-b-2 border-bleu-clair pb-1 font-bold text-vert"
              >
                Voir les {pluriel(donnees.length, "ressource")}
              </button>
            </div>
            <div className="relative px-4 sm:px-7">
              <div className="-mx-4 flex items-end gap-[22px] overflow-x-auto px-4 pt-2.5 [scrollbar-width:none] sm:mx-0 sm:overflow-hidden sm:px-0">
                {etagere.map((r, i) => {
                  const c = couverture(r.id)
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => ouvrir(r)}
                      title={`Ouvrir « ${r.titre} »`}
                      style={{
                        background: c.fond,
                        color: c.texte,
                        height: HAUTEURS[i % HAUTEURS.length],
                      }}
                      className="relative flex w-[148px] flex-none flex-col justify-between rounded-[4px_10px_10px_4px] pb-4 pl-[22px] pr-3.5 pt-[18px] text-left shadow-[inset_8px_0_0_rgba(0,0,0,.18),inset_10px_0_0_rgba(255,255,255,.08),0_14px_22px_rgba(8,48,31,.28)] transition-transform duration-300 hover:-translate-y-2.5"
                    >
                      <span
                        aria-hidden="true"
                        style={{ borderColor: c.texte }}
                        className="absolute inset-y-2.5 left-3.5 right-2.5 rounded-[3px] border opacity-35"
                      />
                      <span className="relative line-clamp-5 font-serif text-lg font-semibold leading-[1.15]">{r.titre}</span>
                      <span className="relative text-xs uppercase tracking-[.06em] opacity-80">
                        {ouverture === r.id ? "Ouverture…" : r.auteur_nom || nomCategorie(r.categorie)}
                      </span>
                    </button>
                  )
                })}
              </div>
              <div
                aria-hidden="true"
                className="-mx-4 h-[18px] rounded bg-[linear-gradient(180deg,#C9A46A,#9C7A45)] shadow-[0_18px_28px_rgba(90,63,18,.25)] sm:-mx-7"
              />
            </div>
          </div>
        </section>
      )}

      {/* Catalogue */}
      <section className="px-5 pb-10 pt-20 sm:px-10 sm:pt-[110px]">
        <div ref={catalogue} className="mx-auto flex max-w-[1200px] scroll-mt-24 flex-col gap-7">
          <div className="flex flex-col gap-3">
            <Surtitre>Bibliothèque</Surtitre>
            <h2 className="font-serif text-[36px] font-medium leading-[1.05] text-vert sm:text-[44px]">Les plus lus</h2>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3.5">
            <div className="flex flex-wrap gap-2">
              <Pastille actif={categorie === null} onClick={() => choisirCategorie(null)}>
                Tout <span className="text-[13px] opacity-70">{donnees.length}</span>
              </Pastille>
              {THEMES.filter((t) => nombreParCategorie[t.cle]).map((t) => (
                <Pastille key={t.cle} actif={categorie === t.cle} onClick={() => choisirCategorie(t.cle)}>
                  {CATEGORIES[t.cle].nom} <span className="text-[13px] opacity-70">{nombreParCategorie[t.cle]}</span>
                </Pastille>
              ))}
            </div>
            {formats.length > 1 && (
              <div role="group" aria-label="Format" className="flex flex-wrap gap-2">
                {formats.map((f) => (
                  <Pastille key={f.cle} actif={format === f.cle} onClick={() => setFormat(format === f.cle ? null : f.cle)}>
                    {f.nom}
                  </Pastille>
                ))}
              </div>
            )}
            <label className="relative inline-flex min-h-11 items-center rounded-full border border-bordure bg-white text-[15px] text-[#2F4A3D] focus-within:border-bleu-fonce">
              <span className="pl-[18px]">Trier :</span>
              <select
                value={tri}
                onChange={(e) => setTri(e.target.value as Tri)}
                className="min-h-11 cursor-pointer appearance-none bg-transparent pl-1.5 pr-10 font-bold text-vert outline-none"
              >
                <option value="avant">Recommandés</option>
                <option value="telecharges">Plus téléchargés</option>
                <option value="recents">Plus récents</option>
                <option value="alpha">Titre (A → Z)</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-4 size-4" aria-hidden="true" />
            </label>
          </div>

          {chargement ? (
            <Message>Chargement de la bibliothèque…</Message>
          ) : erreur ? (
            <Message>La bibliothèque n’a pas pu être chargée. Réessayez dans un instant.</Message>
          ) : liste.length === 0 ? (
            <Message>
              {recherche || categorie
                ? "Aucune ressource ne correspond à votre recherche."
                : "Les premières ressources arrivent bientôt, in shā’ Allah."}
            </Message>
          ) : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,380px),1fr))] gap-[18px]">
              {liste.slice(0, visibles).map((r) => {
                const c = couverture(r.id)
                return (
                  <li key={r.id} className="flex gap-5 rounded-[22px] border border-bordure bg-white p-[22px]">
                    <span
                      aria-hidden="true"
                      style={{ background: c.fond, color: c.texte }}
                      className="h-[86px] w-16 flex-none overflow-hidden rounded-[3px_7px_7px_3px] pb-[7px] pl-[11px] pr-[7px] pt-[9px] text-[10px] font-semibold leading-[1.15] shadow-[inset_5px_0_0_rgba(0,0,0,.18),0_8px_16px_rgba(8,48,31,.2)]"
                    >
                      {r.titre}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="flex flex-wrap items-center gap-2 text-[13px] font-bold uppercase tracking-[.08em] text-surtitre">
                        {nomCategorie(r.categorie)}
                        <span className="rounded-full bg-bleu-pale px-2 py-0.5 text-[11px] tracking-[.06em]">
                          {FORMATS.find((f) => f.cle === r.type)?.nom ?? "PDF"}
                        </span>
                      </span>
                      <h3 className="font-serif text-[21px] font-medium leading-[1.2] text-[#13281E]">{r.titre}</h3>
                      <div className="mt-auto flex items-center justify-between gap-2.5 pt-2.5">
                        <span className="flex min-w-0 flex-col text-sm text-[#5E7A6B]">
                          <span className="truncate">{r.auteur_nom || (r.files_count ? pluriel(r.files_count, "fichier") : "PDF")}</span>
                          {telechargements(r) > 0 && (
                            <span className="text-[13px]">{pluriel(telechargements(r), "téléchargement")}</span>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => ouvrir(r)}
                          disabled={ouverture === r.id}
                          className="inline-flex flex-none items-center gap-1.5 text-sm font-bold text-vert hover:underline disabled:opacity-60"
                        >
                          {ouverture === r.id ? (
                            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Download className="size-4" aria-hidden="true" />
                          )}
                          Télécharger
                          <span className="sr-only"> « {r.titre} »</span>
                        </button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          {liste.length > visibles && (
            <div className="mt-2.5 flex justify-center">
              <Bouton variante="contour" onClick={() => setVisibles((v) => v + PAR_PAGE)} className="min-h-[54px] px-[30px]">
                Afficher plus de ressources
              </Bouton>
            </div>
          )}
          <NoteExemple visible={exemple} />
        </div>
      </section>
    </>
  )
}
