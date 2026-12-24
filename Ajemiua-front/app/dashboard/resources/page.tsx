"use client"

import { api, urlMedia } from "@/lib/api"
import { useCallback, useEffect, useMemo, useState } from "react"
import { Archive, ArchiveRestore, BookOpen, Eye, Pencil, SearchX, Trash2 } from "lucide-react"
import { ConfirmationSuppression, useActionContenu, useSuppression } from "@/components/back-office/contenus/actions"
import { ChoixPdf, type FichierExistant } from "@/components/back-office/contenus/fichiers"
import { CarteEditeur, EtatListe, PageContenus, VideCompact } from "@/components/back-office/contenus/mise-en-page"
import { EtiquetteStatut } from "@/components/back-office/contenus/statut"
import {
  Bouton,
  BoutonIcone,
  Carte,
  Champ,
  CLASSE_SAISIE,
  CLASSE_ZONE_TEXTE,
  Etiquette,
  Interrupteur,
  LienBouton,
  Recherche,
  Tableau,
  type Colonne,
} from "@/components/back-office/ui"
import { useChargement } from "@/hooks/use-chargement"
import { usePermissions } from "@/hooks/use-permissions"
import { CATEGORIES, nomCategorie, type Categorie } from "@/lib/ressources"
import { cn } from "@/lib/utils"
import type { RessourceIslamique } from "@/types"

type Statut = NonNullable<RessourceIslamique["statut"]>

const COULEUR_DOS: Record<Categorie, string> = {
  coran: "#B8893B",
  tajwid: "#0B4A31",
  hadith: "#075A85",
  fiqh: "#1A8CC8",
  aqida: "#08301F",
  general: "#7A5418",
}

const AUTRES_TYPES: Record<string, string> = { audio: "Audio", video: "Vidéo", article: "Article" }

const statutDe = (r: RessourceIslamique): Statut => r.statut ?? "publie"

function descriptionFichier(r: RessourceIslamique): string {
  if (r.type !== "pdf") return `${AUTRES_TYPES[r.type] ?? r.type} · absente de la bibliothèque`
  const n = r.files_count ?? 0
  if (n === 0) return r.url ? "Lien externe" : "Aucun fichier"
  return `PDF${n > 1 ? ` · ${n} fichiers` : ""}`
}

function nomFichier(chemin: string, i: number): string {
  const nom = decodeURIComponent(chemin.split("?")[0].split("/").pop() || "")
  return nom || `Fichier ${i + 1}`
}

interface Formulaire {
  titre: string
  auteur: string
  categorie: Categorie
  resume: string
  enAvant: boolean
}

const vierge = (): Formulaire => ({ titre: "", auteur: "", categorie: "general", resume: "", enAvant: false })
const depuis = (r: RessourceIslamique): Formulaire => ({
  titre: r.titre ?? "",
  auteur: r.auteur_nom ?? "",
  categorie: r.categorie ?? "general",
  resume: r.description ?? "",
  enAvant: Boolean(r.is_featured),
})

/* ------------------------------------------------------------------ éditeur */

function EditeurRessource({
  ressource,
  cle,
  onEnregistree,
  onAnnuler,
}: {
  ressource: RessourceIslamique | null
  cle: number
  onEnregistree: (r: RessourceIslamique) => void
  onAnnuler: () => void
}) {
  const { can } = usePermissions()
  const { enCours, executer } = useActionContenu()
  const [f, setF] = useState<Formulaire>(vierge)
  const [pdf, setPdf] = useState<File[]>([])
  const [erreurs, setErreurs] = useState<{ titre?: string; auteur?: string; pdf?: string }>({})

  // Les fichiers ne sont pas dans la liste : on charge le détail de la ressource ouverte
  const detail = useChargement<RessourceIslamique | null>(
    () => (ressource ? api.ressources.detail(ressource.id) : Promise.resolve(null)),
    null,
    [ressource?.id],
  )

  useEffect(() => {
    setF(ressource ? depuis(ressource) : vierge())
    setPdf([])
    setErreurs({})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ressource?.id, cle])

  const edition = !!ressource
  const modifiable = edition ? can("resources:update") : can("resources:create")
  const statutActuel = ressource ? statutDe(ressource) : null
  const maj = <K extends keyof Formulaire>(k: K, v: Formulaire[K]) => setF((p) => ({ ...p, [k]: v }))

  const existants: FichierExistant[] =
    detail.donnees?.id === ressource?.id
      ? (detail.donnees?.files ?? []).map((fi, i) => ({
          nom: fi.label || nomFichier(fi.fichier, i),
          href: urlMedia(fi.fichier_url || fi.fichier),
        }))
      : []

  const enregistrer = async (statut: Statut) => {
    if (!modifiable) return
    const e: typeof erreurs = {}
    if (!f.titre.trim()) e.titre = "Le titre est requis."
    else if (f.titre.trim().length > 150) e.titre = "150 caractères maximum."
    if (f.auteur.trim().length > 120) e.auteur = "120 caractères maximum."
    if (!edition && pdf.length === 0) e.pdf = "Ajoute le fichier PDF."
    setErreurs(e)
    if (Object.keys(e).length) return

    const fd = new FormData()
    fd.append("titre", f.titre.trim())
    fd.append("auteur_nom", f.auteur.trim())
    fd.append("categorie", f.categorie)
    fd.append("description", f.resume.trim())
    fd.append("statut", statut)
    fd.append("is_featured", String(f.enAvant))
    // L'API remplace tous les fichiers existants dès qu'on en envoie un nouveau
    if (!edition || pdf.length) fd.append("type", "pdf")
    pdf.forEach((p) => fd.append("fichiers", p))

    const succes = statut === "publie" ? (statutActuel === "publie" ? "Ressource enregistrée" : "Ressource publiée") : "Brouillon enregistré"
    const r = await executer(
      () => (ressource ? api.ressources.modifier(ressource.id, fd) : api.ressources.creer(fd)),
      succes,
    )
    if (r.ok) {
      setPdf([])
      onEnregistree(r.valeur)
      if (ressource) detail.recharger()
    }
  }

  if (!edition && !can("resources:create")) {
    return (
      <Carte className="flex flex-[1_1_320px] flex-col gap-2 p-6">
        <h2 className="font-serif text-[26px] font-medium">Détail</h2>
        <p className="text-sm text-gris">Choisis une ressource dans la liste pour la consulter.</p>
      </Carte>
    )
  }

  return (
    <CarteEditeur
      titre={edition ? "Modifier le livre" : "Ajouter un livre"}
      cle={`${ressource?.id ?? "nouveau"}-${cle}`}
      className="flex-[1_1_320px] sm:p-6"
      lectureSeule={!modifiable}
      onSubmit={() => enregistrer("publie")}
      etiquette={statutActuel && <EtiquetteStatut statut={statutActuel} />}
      pied={
        <>
          {edition && (
            <Bouton variante="discret" taille="sm" onClick={onAnnuler} disabled={enCours}>
              {modifiable ? "Annuler" : "Fermer"}
            </Bouton>
          )}
          {modifiable && (
            <>
              <Bouton variante="discret" taille="sm" onClick={() => enregistrer("brouillon")} disabled={enCours}>
                {statutActuel === "publie" ? "Repasser en brouillon" : statutActuel === "brouillon" ? "Enregistrer le brouillon" : "Brouillon"}
              </Bouton>
              <Bouton type="submit" taille="sm" className="flex-1" disabled={enCours}>
                {enCours ? "Envoi…" : statutActuel === "publie" ? "Enregistrer" : "Publier"}
              </Bouton>
            </>
          )}
        </>
      }
    >
      <ChoixPdf
        label="Fichier PDF"
        requis={!edition}
        existants={existants}
        fichiers={pdf}
        onFichiers={setPdf}
        erreur={erreurs.pdf ?? (detail.erreur && edition ? "Impossible d'afficher le fichier actuel." : null)}
      />
      <Champ label="Titre" requis erreur={erreurs.titre}>
        {(id) => <input id={id} className={CLASSE_SAISIE} value={f.titre} onChange={(e) => maj("titre", e.target.value)} />}
      </Champ>
      <Champ label="Auteur" erreur={erreurs.auteur}>
        {(id) => <input id={id} className={CLASSE_SAISIE} value={f.auteur} onChange={(e) => maj("auteur", e.target.value)} />}
      </Champ>
      <Champ label="Thème">
        {(id) => (
          <select id={id} className={CLASSE_SAISIE} value={f.categorie} onChange={(e) => maj("categorie", e.target.value as Categorie)}>
            {(Object.keys(CATEGORIES) as Categorie[]).map((c) => (
              <option key={c} value={c}>
                {CATEGORIES[c].nom}
              </option>
            ))}
          </select>
        )}
      </Champ>
      <Champ label="Résumé">
        {(id) => (
          <textarea
            id={id}
            className={cn(CLASSE_ZONE_TEXTE, "min-h-[100px]")}
            value={f.resume}
            onChange={(e) => maj("resume", e.target.value)}
          />
        )}
      </Champ>
      <div className="flex items-center justify-between gap-4">
        <span className="flex flex-col gap-0.5">
          <b className="text-sm text-encre">Mettre en avant</b>
          <span className="text-[13px] text-gris">Affichée en premier dans la bibliothèque.</span>
        </span>
        <Interrupteur actif={f.enAvant} onChange={(v) => maj("enAvant", v)} label="Mettre en avant" />
      </div>
      {!edition && (
        <p className="text-[13px] text-gris">
          « Publier » la rend visible et prévient les membres par notification ; un brouillon reste invisible sur le site.
        </p>
      )}
    </CarteEditeur>
  )
}

/* ------------------------------------------------------------------ page */

export default function PageRessources() {
  const { can } = usePermissions()
  const lecture = can("resources:read")
  const { donnees, chargement, erreur, recharger } = useChargement<RessourceIslamique[]>(
    () => (lecture ? api.ressources.lister() : Promise.resolve([])),
    [],
    [lecture],
  )
  const { enCours, executer } = useActionContenu()
  const [theme, setTheme] = useState<Categorie | null>(null)
  const [recherche, setRecherche] = useState("")
  const [selectionId, setSelectionId] = useState<number | null>(null)
  const [demande, setDemande] = useState(0)

  const selection = donnees.find((r) => r.id === selectionId) ?? null
  const ouvrir = useCallback((id: number | null) => {
    setSelectionId(id)
    setDemande((d) => d + 1)
  }, [])

  const parTheme = useMemo(() => {
    const n: Partial<Record<Categorie, number>> = {}
    for (const r of donnees) n[r.categorie ?? "general"] = (n[r.categorie ?? "general"] ?? 0) + 1
    return n
  }, [donnees])

  const q = recherche.trim().toLowerCase()
  const visibles = useMemo(
    () =>
      [...donnees]
        .filter((r) => !theme || (r.categorie ?? "general") === theme)
        .filter((r) => !q || `${r.titre} ${r.auteur_nom ?? ""} ${r.description ?? ""}`.toLowerCase().includes(q))
        .sort((a, b) => (b.updated_at || b.created_at || "").localeCompare(a.updated_at || a.created_at || "") || b.id - a.id),
    [donnees, theme, q],
  )

  const basculerArchive = async (r: RessourceIslamique) => {
    const archivee = statutDe(r) === "archive"
    const fd = new FormData()
    fd.append("statut", archivee ? "publie" : "archive")
    const res = await executer(
      () => api.ressources.modifier(r.id, fd),
      archivee ? "Ressource republiée" : "Ressource archivée",
    )
    if (res.ok) recharger()
  }

  const suppression = useSuppression<RessourceIslamique>({
    supprimer: (cibles) => Promise.all(cibles.map((r) => api.ressources.supprimer(r.id))),
    succes: () => "Ressource supprimée",
    apres: (cibles) => {
      if (cibles.some((r) => r.id === selectionId)) setSelectionId(null)
      recharger()
    },
  })

  const colonnes: Colonne<RessourceIslamique>[] = [
    {
      cle: "titre",
      titre: "Titre",
      className: "w-[38%]",
      rendu: (r) => (
        <span className="flex items-center gap-3.5">
          <span
            aria-hidden="true"
            className="h-[46px] w-[34px] flex-none rounded-[3px_6px_6px_3px] shadow-[inset_4px_0_0_rgba(0,0,0,.18)]"
            style={{ background: COULEUR_DOS[r.categorie ?? "general"] }}
          />
          <span className="flex min-w-0 flex-col gap-0.5">
            <b className="text-encre">{r.titre}</b>
            {r.auteur_nom && <span className="text-[13px] text-gris">{r.auteur_nom}</span>}
          </span>
        </span>
      ),
    },
    { cle: "theme", titre: "Thème", rendu: (r) => <Etiquette ton="bleu">{nomCategorie(r.categorie)}</Etiquette> },
    { cle: "fichier", titre: "Fichier", rendu: (r) => <span className="text-gris">{descriptionFichier(r)}</span> },
    {
      cle: "telechargements",
      titre: "Téléchargements",
      rendu: (r) => <span className="font-semibold tabular-nums text-encre">{(r.telechargements ?? 0).toLocaleString("fr-FR")}</span>,
    },
    {
      cle: "statut",
      titre: "Statut",
      rendu: (r) => (
        <span className="flex flex-wrap gap-1.5">
          <EtiquetteStatut statut={statutDe(r)} />
          {r.is_featured && <Etiquette ton="or">En avant</Etiquette>}
        </span>
      ),
    },
    {
      cle: "actions",
      titre: <span className="sr-only">Actions</span>,
      rendu: (r) => (
        <span className="flex justify-end gap-1.5">
          <BoutonIcone
            icone={can("resources:update") ? Pencil : Eye}
            label={`${can("resources:update") ? "Modifier" : "Voir"} « ${r.titre} »`}
            onClick={() => ouvrir(r.id)}
          />
          {can("resources:update") && (
            <BoutonIcone
              icone={statutDe(r) === "archive" ? ArchiveRestore : Archive}
              label={`${statutDe(r) === "archive" ? "Republier" : "Archiver"} « ${r.titre} »`}
              onClick={() => basculerArchive(r)}
              disabled={enCours}
            />
          )}
          {can("resources:delete") && (
            <BoutonIcone icone={Trash2} danger label={`Supprimer « ${r.titre} »`} onClick={() => suppression.demander(r)} />
          )}
        </span>
      ),
    },
  ]

  return (
    <PageContenus
      codeLecture="resources:read"
      titre="Ressources"
      sousTitre="Les livres et supports PDF téléchargeables depuis la bibliothèque du site."
      actions={
        <LienBouton href="/resources" variante="discret" taille="sm">
          <BookOpen className="size-[17px]" strokeWidth={1.9} aria-hidden="true" />
          Voir la bibliothèque
        </LienBouton>
      }
    >
      <div className="flex flex-wrap items-start gap-5">
        <Carte className="flex flex-[999_1_640px] flex-col gap-4 p-4 sm:p-[22px]">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer par thème">
            {(Object.keys(CATEGORIES) as Categorie[]).map((c) => {
              const on = theme === c
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setTheme(on ? null : c)}
                  className={cn(
                    "inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-bold transition-colors",
                    on ? "bg-vert text-white" : "bg-[#EEF2EF] text-gris hover:text-vert",
                  )}
                >
                  {CATEGORIES[c].nom}
                  <b className={on ? "text-white" : "text-encre"}>{parTheme[c] ?? 0}</b>
                </button>
              )
            })}
          </div>
          <Recherche valeur={recherche} onChange={setRecherche} placeholder="Rechercher un titre ou un auteur" />
          <EtatListe
            chargement={chargement}
            erreur={erreur}
            onReessayer={recharger}
            estVide={visibles.length === 0}
            vide={
              <VideCompact icone={q || theme ? SearchX : BookOpen}>
                {q || theme ? "Aucune ressource ne correspond à ces filtres." : "Aucune ressource pour le moment."}
              </VideCompact>
            }
          >
            <Tableau colonnes={colonnes} lignes={visibles} cle={(r) => r.id} largeurMin={760} className="rounded-2xl" />
          </EtatListe>
          <span className="text-[13px] font-medium text-gris">
            Seules les ressources publiées au format PDF apparaissent dans la bibliothèque ; celles mises en avant sont affichées en premier.
          </span>
        </Carte>

        <EditeurRessource
          ressource={selection}
          cle={demande}
          onAnnuler={() => ouvrir(null)}
          onEnregistree={(r) => {
            setSelectionId(r.id)
            recharger()
          }}
        />
      </div>

      <ConfirmationSuppression
        {...suppression.proprietes}
        titre={`Supprimer « ${suppression.cibles[0]?.titre ?? ""} » ?`}
        description="La ressource et ses fichiers seront supprimés définitivement. Pour la retirer du site sans la perdre, archive-la."
      />
    </PageContenus>
  )
}
