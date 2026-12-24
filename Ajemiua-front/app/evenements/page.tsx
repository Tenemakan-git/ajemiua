"use client"

import { api } from "@/lib/api"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ChevronDown, FileText, Link2, MapPin, Search } from "lucide-react"
import { Footer } from "@/components/layout/footer"
import { ALaUne } from "@/components/evenements/a-la-une"
import { Billet } from "@/components/evenements/billet"
import { CarteEvenement } from "@/components/evenements/carte"
import { Details } from "@/components/evenements/details"
import { Inscription, type Coordonnees } from "@/components/evenements/inscription"
import { ajouterAgenda, imageEvenement, partagerEvenement, supportsEvenement } from "@/components/evenements/outils"
import { Bouton, Khatam, Message, MotifKhatam, NoteExemple, Pastille, Photo, Surtitre, Titre } from "@/components/site/elements"
import { useAuth } from "@/contexts/AuthContext"
import { useDonnees } from "@/hooks/use-donnees"
import { useToast } from "@/hooks/use-toast"
import { dateCourte, moisAnnee } from "@/lib/dates"
import { chargerEvenements, debutEvenement, estPasse, parDate } from "@/lib/evenements"
import { EVENEMENTS_EXEMPLE } from "@/lib/exemples"
import { cn } from "@/lib/utils"
import type { Evenement, InscriptionEvenement } from "@/types"

type Onglet = "avenir" | "passes"
type Tri = "date" | "populaires"
const PAR_PAGE = 6

const normaliser = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

export default function EvenementsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const { donnees, chargement, erreur, exemple } = useDonnees(chargerEvenements, EVENEMENTS_EXEMPLE)

  const [onglet, setOnglet] = useState<Onglet>("avenir")
  const [recherche, setRecherche] = useState("")
  const [lieu, setLieu] = useState("")
  const [type, setType] = useState<string | null>(null)
  const [tri, setTri] = useState<Tri>("date")
  const [visibles, setVisibles] = useState(PAR_PAGE)

  const [inscritsIds, setInscritsIds] = useState<Set<number>>(new Set())
  const [nouveauxInscrits, setNouveauxInscrits] = useState<Record<number, number>>({})
  const [aInscrire, setAInscrire] = useState<Evenement | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [detail, setDetail] = useState<Evenement | null>(null)
  const [billet, setBillet] = useState<{ evenement: Evenement; inscription: InscriptionEvenement; nom: string } | null>(null)
  const filtres = useRef<HTMLDivElement>(null)

  // Le nombre d'inscrits tient compte des inscriptions faites sur cette page
  const evenements = useMemo(
    () =>
      donnees.map((e) =>
        nouveauxInscrits[e.id] ? { ...e, inscriptions_count: (e.inscriptions_count ?? 0) + nouveauxInscrits[e.id] } : e,
      ),
    [donnees, nouveauxInscrits],
  )

  useEffect(() => {
    if (!user) {
      setInscritsIds(new Set())
      return
    }
    api.inscriptions.miennes().then(
      (mine) => setInscritsIds(new Set(mine.map((i) => i.evenement))),
      () => undefined, // l'agenda reste utilisable sans l'état « inscrit »
    )
  }, [user])

  const aVenir = useMemo(() => evenements.filter((e) => !estPasse(e)).sort(parDate), [evenements])
  const passes = useMemo(() => evenements.filter((e) => estPasse(e)).sort((a, b) => parDate(b, a)), [evenements])
  const prochain = aVenir[0] ?? null

  const types = useMemo(
    () => [...new Set(evenements.map((e) => (e.type || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr")),
    [evenements],
  )

  const filtrer = useCallback(
    (liste: Evenement[]) => {
      const q = normaliser(recherche.trim())
      const l = normaliser(lieu.trim())
      return liste.filter((e) => {
        if (type && (e.type || "").trim() !== type) return false
        if (q && !normaliser([e.titre, e.description, e.type, e.intervenant].filter(Boolean).join(" ")).includes(q)) return false
        if (l && !normaliser([e.lieu_nom, e.lieu_adresse].filter(Boolean).join(" ")).includes(l)) return false
        return true
      })
    },
    [recherche, lieu, type],
  )

  const avenirFiltres = useMemo(() => filtrer(aVenir), [filtrer, aVenir])
  const passesFiltres = useMemo(() => filtrer(passes), [filtrer, passes])

  const liste = useMemo(() => {
    const base = onglet === "avenir" ? avenirFiltres : passesFiltres
    if (tri === "date") return base
    return [...base].sort((a, b) => (b.inscriptions_count ?? 0) - (a.inscriptions_count ?? 0))
  }, [onglet, avenirFiltres, passesFiltres, tri])

  const affiches = liste.slice(0, visibles)

  // Regroupement par mois (seulement quand la liste est triée par date)
  const groupes = useMemo(() => {
    if (tri !== "date") return [{ titre: null as string | null, evenements: affiches }]
    const res: { titre: string | null; evenements: Evenement[] }[] = []
    for (const e of affiches) {
      const mois = moisAnnee(debutEvenement(e))
      const dernier = res[res.length - 1]
      if (dernier?.titre === mois) dernier.evenements.push(e)
      else res.push({ titre: mois, evenements: [e] })
    }
    return res
  }, [affiches, tri])

  useEffect(() => setVisibles(PAR_PAGE), [onglet, recherche, lieu, type, tri])

  // Lien partagé : /evenements#evt-12 ouvre directement l'événement
  useEffect(() => {
    if (chargement) return
    const ouvrirDepuisAncre = () => {
      const id = Number(window.location.hash.match(/^#evt-(-?\d+)$/)?.[1])
      const cible = Number.isFinite(id) ? evenements.find((e) => e.id === id) : undefined
      if (!cible) return
      setOnglet(estPasse(cible) ? "passes" : "avenir")
      setDetail(cible)
    }
    ouvrirDepuisAncre()
    window.addEventListener("hashchange", ouvrirDepuisAncre)
    return () => window.removeEventListener("hashchange", ouvrirDepuisAncre)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule fois, une fois les données chargées
  }, [chargement])

  const fermerDetail = () => {
    setDetail(null)
    if (window.location.hash.startsWith("#evt-")) history.replaceState(null, "", window.location.pathname + window.location.search)
  }

  const partager = async (e: Evenement) => {
    const resultat = await partagerEvenement(e)
    if (resultat === "copie") toast({ title: "Lien copié", description: "Le lien de l’événement est dans le presse-papiers." })
    if (resultat === "echec") toast({ title: "Impossible de copier le lien", variant: "destructive" })
  }

  const ouvrirInscription = (e: Evenement) => {
    if (user && inscritsIds.has(e.id)) return
    setDetail(null)
    setAInscrire(e)
  }

  const confirmerInscription = async ({ nom, email, telephone }: Coordonnees) => {
    if (!aInscrire) return
    if (!user && (!nom || !email)) {
      toast({ title: "Champs requis", description: "Indiquez votre nom complet et votre e-mail.", variant: "destructive" })
      return
    }
    try {
      setEnvoi(true)
      const inscription = await api.inscriptions.inscrire({
        evenement: aInscrire.id,
        nom_complet: user ? undefined : nom,
        email: user ? undefined : email,
        telephone: user ? undefined : telephone || undefined,
      })
      const id = aInscrire.id
      if (user) setInscritsIds((prec) => new Set(prec).add(id))
      setNouveauxInscrits((prec) => ({ ...prec, [id]: (prec[id] ?? 0) + 1 }))
      toast({ title: "Inscription confirmée", description: `Vous êtes inscrit à « ${aInscrire.titre} ».` })
      setAInscrire(null)
      setBillet({ evenement: aInscrire, inscription, nom: user ? `${user.prenom} ${user.nom}` : nom })
    } catch (err) {
      toast({
        title: "Inscription impossible",
        description: err instanceof Error ? err.message : "Réessayez dans un instant.",
        variant: "destructive",
      })
    } finally {
      setEnvoi(false)
    }
  }

  const voirPasses = () => {
    setOnglet("passes")
    filtres.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  const souvenirs = passes.filter((e) => imageEvenement(e)).slice(0, 3)
  const supports = useMemo(
    () =>
      [...evenements]
        .sort((a, b) => parDate(b, a))
        .flatMap((e) => supportsEvenement(e).map((s) => ({ ...s, evenement: e })))
        .slice(0, 3),
    [evenements],
  )

  const champ =
    "flex min-h-[54px] min-w-0 items-center gap-2.5 rounded-full border border-bordure px-[18px] text-discret focus-within:border-bleu-fonce"

  return (
    <div className="flex min-h-screen flex-col bg-white text-encre">
      <main className="flex-1">
        <ALaUne
          evenement={prochain}
          inscrit={!!prochain && !!user && inscritsIds.has(prochain.id)}
          onInscrire={ouvrirInscription}
          onAgenda={ajouterAgenda}
          onPartager={partager}
        />

        {/* Recherche et filtres */}
        <section className="px-5 sm:px-10">
          <div
            ref={filtres}
            className="relative mx-auto -mt-[90px] flex max-w-[1280px] scroll-mt-24 flex-col gap-[18px] rounded-[26px] border border-trait bg-white p-5 shadow-[0_30px_70px_rgba(11,74,49,.12)] sm:px-7 sm:py-6"
          >
            <div className="flex flex-wrap items-center gap-3.5">
              <div role="tablist" aria-label="Période" className="inline-flex rounded-full bg-brume p-[5px]">
                {(
                  [
                    ["avenir", "À venir", avenirFiltres.length],
                    ["passes", "Passés", passesFiltres.length],
                  ] as const
                ).map(([cle, libelle, nombre]) => {
                  const actif = onglet === cle
                  return (
                    <button
                      key={cle}
                      type="button"
                      role="tab"
                      aria-selected={actif}
                      onClick={() => setOnglet(cle)}
                      className={cn(
                        "inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-[15px] transition-colors",
                        actif ? "bg-white font-bold text-vert shadow-[0_4px_12px_rgba(11,74,49,.1)]" : "font-semibold text-gris",
                      )}
                    >
                      {libelle}
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs",
                          actif ? "bg-bleu-pale text-surtitre" : "bg-trait text-gris",
                        )}
                      >
                        {nombre}
                      </span>
                    </button>
                  )
                })}
              </div>
              <label className={cn(champ, "flex-[1_1_280px]")}>
                <Search className="size-[18px] flex-none" aria-hidden="true" />
                <span className="sr-only">Rechercher</span>
                <input
                  type="search"
                  value={recherche}
                  onChange={(e) => setRecherche(e.target.value)}
                  placeholder="Rechercher un titre, un thème, un intervenant…"
                  className="min-w-0 flex-1 bg-transparent text-[15px] text-encre outline-none placeholder:text-discret"
                />
              </label>
              <label className={cn(champ, "flex-[1_1_200px] sm:flex-[0_1_240px]")}>
                <MapPin className="size-[18px] flex-none" aria-hidden="true" />
                <span className="sr-only">Lieu</span>
                <input
                  type="search"
                  value={lieu}
                  onChange={(e) => setLieu(e.target.value)}
                  placeholder="Lieu ou campus"
                  className="min-w-0 flex-1 bg-transparent text-[15px] text-encre outline-none placeholder:text-discret"
                />
              </label>
              <label className="relative inline-flex min-h-[54px] items-center rounded-full border border-bordure text-sm font-semibold text-encre focus-within:border-bleu-fonce">
                <span className="sr-only">Trier</span>
                <select
                  value={tri}
                  onChange={(e) => setTri(e.target.value as Tri)}
                  className="min-h-[52px] cursor-pointer appearance-none rounded-full bg-transparent pl-5 pr-11 outline-none"
                >
                  <option value="date">{onglet === "avenir" ? "Plus proches d’abord" : "Plus récents d’abord"}</option>
                  <option value="populaires">Plus d’inscrits</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-4 size-4" aria-hidden="true" />
              </label>
            </div>
            {types.length > 1 && (
              <div className="flex flex-wrap gap-2">
                <Pastille actif={type === null} onClick={() => setType(null)}>
                  Tous
                </Pastille>
                {types.map((t) => (
                  <Pastille key={t} actif={type === t} onClick={() => setType(t)}>
                    {t}
                  </Pastille>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Agenda par mois */}
        <section className="mx-auto flex max-w-[1280px] flex-col gap-16 px-5 pt-16 sm:px-10 sm:pt-[90px]">
          {chargement ? (
            <Message>Chargement de l’agenda…</Message>
          ) : erreur ? (
            <Message>L’agenda n’a pas pu être chargé. Réessayez dans un instant.</Message>
          ) : liste.length === 0 ? (
            <Message>
              {recherche || lieu || type
                ? "Aucun événement ne correspond à votre recherche."
                : onglet === "avenir"
                  ? "Aucun événement à venir pour le moment. Revenez bientôt, in shā’ Allah."
                  : "Aucun événement passé pour le moment."}
            </Message>
          ) : (
            groupes.map((g) => (
              <div key={g.titre ?? "tous"} className="flex flex-col gap-6">
                {g.titre && (
                  <div className="flex items-baseline gap-4">
                    <h2 className="font-serif text-[32px] font-medium text-encre sm:text-[40px]">{g.titre}</h2>
                    <span aria-hidden="true" className="h-px flex-1 bg-bordure" />
                    <span className="text-sm text-discret">
                      {g.evenements.length} événement{g.evenements.length > 1 ? "s" : ""}
                    </span>
                  </div>
                )}
                <div className="flex flex-wrap gap-6">
                  {g.evenements.map((e) => (
                    <CarteEvenement
                      key={e.id}
                      evenement={e}
                      passe={onglet === "passes"}
                      inscrit={!!user && inscritsIds.has(e.id)}
                      onOuvrir={() => setDetail(e)}
                      onInscrire={() => ouvrirInscription(e)}
                    />
                  ))}
                  {/* garde des cartes de même largeur sur la dernière ligne */}
                  <span aria-hidden="true" className="hidden flex-[1_1_360px] md:block" />
                  <span aria-hidden="true" className="hidden flex-[1_1_360px] md:block" />
                </div>
              </div>
            ))
          )}
          {liste.length > visibles && (
            <div className="-mt-8 flex justify-center">
              <Bouton variante="contour" onClick={() => setVisibles((v) => v + PAR_PAGE)}>
                Afficher plus d’événements
              </Bouton>
            </div>
          )}
          <NoteExemple visible={exemple} />
        </section>

        {/* Événements passés */}
        {souvenirs.length > 0 && (
          <section className="px-5 pt-24 sm:px-10 sm:pt-[120px]">
            <div className="mx-auto flex max-w-[1200px] flex-col gap-8">
              <div className="flex flex-wrap items-end justify-between gap-5">
                <div className="flex max-w-[620px] flex-col gap-3.5">
                  <Surtitre>Ils ont eu lieu</Surtitre>
                  <Titre>Retour en images.</Titre>
                </div>
                <Bouton variante="contour" taille="sm" className="min-h-12" onClick={voirPasses}>
                  Voir tous les événements passés
                </Bouton>
              </div>
              <div className="flex flex-wrap gap-5">
                {souvenirs.map((e, i) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => setDetail(e)}
                    className={cn(
                      "group relative flex h-[320px] min-w-0 items-end overflow-hidden rounded-3xl text-left text-white sm:h-[440px]",
                      i === 0 ? "flex-[1.6_1_min(100%,520px)]" : "flex-[1_1_min(100%,300px)]",
                    )}
                  >
                    <Photo
                      src={imageEvenement(e) as string}
                      alt={e.titre}
                      position="center 30%"
                      sizes="(min-width: 1024px) 600px, 100vw"
                      className="transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,48,31,0)_45%,rgba(8,48,31,.9)_100%)]"
                    />
                    <span className="relative flex flex-col gap-1 p-6">
                      <span className="text-[13px] font-bold text-bleu-clair">{dateCourte(debutEvenement(e))}</span>
                      <span className={cn("font-serif leading-[1.15]", i === 0 ? "text-[30px]" : "text-2xl")}>{e.titre}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Supports des conférences */}
        {supports.length > 0 && (
          <section className="px-5 pt-20 sm:px-10 sm:pt-[100px]">
            <div className="relative mx-auto flex max-w-[1280px] flex-wrap items-center gap-12 overflow-hidden rounded-[32px] bg-vert p-8 text-white sm:p-14">
              <MotifKhatam id="motif-supports" />
              <div className="relative flex min-w-0 flex-[1_1_min(100%,380px)] flex-col gap-4">
                <span className="inline-flex items-center gap-2.5 text-[13px] font-bold uppercase tracking-[.14em] text-bleu-clair">
                  <Khatam />
                  Vous avez manqué une conférence ?
                </span>
                <h2 className="font-serif text-[clamp(32px,3.2vw,44px)] font-medium leading-[1.1]">
                  Les supports restent disponibles.
                </h2>
                <p className="text-base leading-[1.7] text-menthe">
                  Présentations PDF et liens partagés après les événements.
                </p>
              </div>
              <div className="relative flex min-w-0 flex-[1_1_min(100%,420px)] flex-col gap-3">
                {supports.map((s) => (
                  <a
                    key={s.url}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3.5 rounded-2xl border border-white/15 bg-white/[.08] px-[18px] py-4 transition-colors hover:bg-white/[.14]"
                  >
                    <span className="flex size-11 flex-none items-center justify-center rounded-xl bg-bleu-fonce">
                      {s.lien ? <Link2 className="size-5" aria-hidden="true" /> : <FileText className="size-5" aria-hidden="true" />}
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate text-[15px] font-bold">{s.titre}</span>
                      <span className="text-[13px] text-menthe-fonce">
                        {s.evenement.type || "Événement"} du {dateCourte(debutEvenement(s.evenement))} · {s.detail}
                      </span>
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </section>
        )}
        <div className="h-24 sm:h-[110px]" />
      </main>
      <Footer />

      <Details
        evenement={detail}
        inscrit={!!detail && !!user && inscritsIds.has(detail.id)}
        onFermer={fermerDetail}
        onInscrire={ouvrirInscription}
        onPartager={partager}
        onAgenda={ajouterAgenda}
      />
      <Inscription
        evenement={aInscrire}
        utilisateur={user}
        envoi={envoi}
        onFermer={() => setAInscrire(null)}
        onConfirmer={confirmerInscription}
      />
      <Billet
        evenement={billet?.evenement ?? null}
        inscription={billet?.inscription ?? null}
        nom={billet?.nom}
        onFermer={() => setBillet(null)}
      />
    </div>
  )
}
