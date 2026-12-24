"use client"

/**
 * Archives du bureau : actualités archivées (remise en ligne), événements passés ou archivés,
 * et documents d'archive (comptes rendus, bilans…) gérés sur /api/archives/.
 */
import { useMemo, useState } from "react"
import Link from "next/link"
import { CalendarDays, FileText, Newspaper, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react"
import { api } from "@/lib/api"
import { ConfirmationSuppression, DeclencheurNouveau, useActionContenu, useSuppression } from "@/components/back-office/contenus/actions"
import { EtatListe, PageContenus } from "@/components/back-office/contenus/mise-en-page"
import {
  Bouton,
  BoutonIcone,
  CLASSE_SAISIE,
  CLASSE_ZONE_TEXTE,
  Champ,
  Carte,
  Etiquette,
  Onglets,
  PanneauFormulaire,
  Recherche,
  Tableau,
  Vide,
  type Colonne,
} from "@/components/back-office/ui"
import { useChargement, type Chargement } from "@/hooks/use-chargement"
import { usePermissions } from "@/hooks/use-permissions"
import { dateCourte } from "@/lib/dates"
import { debutEvenement, estPasse } from "@/lib/evenements"
import type { Actualite, Archive, Evenement } from "@/types"

type Vue = "actualites" | "evenements" | "documents"

const TYPES_DOCUMENT = ["Compte rendu", "Bilan", "Rapport", "Note", "Autre"]
const MAX_TITRE = 200
const MAX_TYPE = 50

const contient = (texte: string, q: string) => texte.toLowerCase().includes(q.trim().toLowerCase())

/* ------------------------------------------------------------------ actualités archivées */

const actualiteArchivee = (a: Actualite) => !!a.archived
const evenementPasse = (e: Evenement) => e.statut !== "brouillon" && (e.statut === "archive" || estPasse(e))

function ActualitesArchivees({ recherche, etat }: { recherche: string; etat: Chargement<Actualite[]> }) {
  const { can } = usePermissions()
  const { executer, enCours } = useActionContenu()
  const { donnees, chargement, erreur, recharger, setDonnees } = etat
  const archivees = donnees.filter((a) => actualiteArchivee(a) && contient(a.titre, recherche))

  const remettre = async (a: Actualite) => {
    const fd = new FormData()
    fd.append("archived", "false")
    fd.append("duree", "jamais")
    const r = await executer(() => api.actualites.modifier(a.id, fd), "Actualité remise en ligne")
    if (r.ok) setDonnees((l) => l.map((x) => (x.id === a.id ? r.valeur : x)))
  }

  const colonnes: Colonne<Actualite>[] = [
    { cle: "titre", titre: "Actualité", rendu: (a) => <b className="text-encre">{a.titre}</b> },
    { cle: "date", titre: "Publiée le", rendu: (a) => <span className="whitespace-nowrap">{dateCourte(a.date || a.created_at || "")}</span> },
    {
      cle: "actions",
      titre: <span className="sr-only">Actions</span>,
      className: "text-right",
      rendu: (a) =>
        can("news:update") ? (
          <Bouton variante="discret" taille="sm" disabled={enCours} onClick={() => remettre(a)}>
            <RotateCcw className="size-4" strokeWidth={1.9} aria-hidden="true" />
            Remettre en ligne
          </Bouton>
        ) : null,
    },
  ]

  return (
    <EtatListe
      chargement={chargement}
      erreur={erreur}
      onReessayer={recharger}
      estVide={!archivees.length}
      vide={<Vide icone={Newspaper} titre="Aucune actualité archivée" texte="Les actualités archivées ou dont la durée d'affichage est dépassée apparaissent ici." />}
    >
      <Tableau colonnes={colonnes} lignes={archivees} cle={(a) => a.id} largeurMin={560} />
    </EtatListe>
  )
}

/* ------------------------------------------------------------------ événements passés */

function EvenementsPasses({ recherche, etat }: { recherche: string; etat: Chargement<Evenement[]> }) {
  const { donnees, chargement, erreur, recharger } = etat
  const passes = useMemo(
    () =>
      donnees
        .filter((e) => evenementPasse(e) && contient(e.titre, recherche))
        .sort((a, b) => debutEvenement(b).localeCompare(debutEvenement(a))),
    [donnees, recherche],
  )

  const colonnes: Colonne<Evenement>[] = [
    { cle: "titre", titre: "Événement", rendu: (e) => <b className="text-encre">{e.titre}</b> },
    { cle: "date", titre: "Date", rendu: (e) => <span className="whitespace-nowrap">{dateCourte(debutEvenement(e))}</span> },
    { cle: "lieu", titre: "Lieu", rendu: (e) => e.lieu_nom || "—" },
    {
      cle: "inscrits",
      titre: "Inscrits",
      rendu: (e) => <span className="tabular-nums">{e.inscriptions_count ?? 0}</span>,
    },
    {
      cle: "statut",
      titre: "Statut",
      rendu: (e) => (e.statut === "annule" ? <Etiquette ton="rouge">Annulé</Etiquette> : <Etiquette ton="gris">Archivé</Etiquette>),
    },
    {
      cle: "actions",
      titre: <span className="sr-only">Actions</span>,
      className: "text-right",
      rendu: (e) => (
        <Link href={`/dashboard/events/${e.id}`} className="text-sm font-semibold text-vert hover:underline">
          Voir le bilan
        </Link>
      ),
    },
  ]

  return (
    <EtatListe
      chargement={chargement}
      erreur={erreur}
      onReessayer={recharger}
      estVide={!passes.length}
      vide={<Vide icone={CalendarDays} titre="Aucun événement passé" texte="Les événements terminés ou archivés apparaissent ici avec leur liste d'inscrits." />}
    >
      <Tableau colonnes={colonnes} lignes={passes} cle={(e) => e.id} largeurMin={720} />
    </EtatListe>
  )
}

/* ------------------------------------------------------------------ documents d'archive */

interface SaisieDocument {
  titre: string
  type: string
  contenu: string
}
const VIERGE: SaisieDocument = { titre: "", type: TYPES_DOCUMENT[0], contenu: "" }

function PanneauDocument({
  ouvert,
  document,
  onFermer,
  onEnregistre,
}: {
  ouvert: boolean
  document: Archive | null
  onFermer: () => void
  onEnregistre: (a: Archive) => void
}) {
  const [saisie, setSaisie] = useState<SaisieDocument>(VIERGE)
  const [erreurs, setErreurs] = useState<Record<string, string>>({})
  const [cle, setCle] = useState<number | "nouveau" | null>(null)
  const { executer, enCours } = useActionContenu()
  const { can } = usePermissions()
  const modifiable = document ? can("archives:update") : can("archives:create")

  const courant = document ? document.id : "nouveau"
  if (ouvert && cle !== courant) {
    setCle(courant)
    setErreurs({})
    setSaisie(document ? { titre: document.titre, type: document.type || TYPES_DOCUMENT[0], contenu: document.contenu } : VIERGE)
  }
  if (!ouvert && cle !== null) setCle(null)

  const enregistrer = async () => {
    const e: Record<string, string> = {}
    if (!saisie.titre.trim()) e.titre = "Le titre est requis."
    else if (saisie.titre.trim().length > MAX_TITRE) e.titre = `${MAX_TITRE} caractères maximum.`
    if (!saisie.type.trim()) e.type = "Le type est requis."
    if (!saisie.contenu.trim()) e.contenu = "Le contenu est requis."
    setErreurs(e)
    if (Object.keys(e).length) return
    const donnees = { titre: saisie.titre.trim(), type: saisie.type.trim(), contenu: saisie.contenu.trim() }
    const r = await executer(
      () => (document ? api.archives.modifier(document.id, donnees) : api.archives.creer(donnees)),
      document ? "Document modifié" : "Document archivé",
    )
    if (r.ok) onEnregistre(r.valeur)
  }

  return (
    <PanneauFormulaire
      ouvert={ouvert}
      onOuvertChange={(v) => !v && !enCours && onFermer()}
      titre={document ? (modifiable ? "Modifier le document" : document.titre) : "Nouveau document d'archive"}
      description="Compte rendu de réunion, bilan d'activité, rapport… gardés par le bureau."
      onSubmit={() => modifiable && enregistrer()}
      pied={
        <>
          <Bouton variante="discret" taille="sm" onClick={onFermer} disabled={enCours}>
            {modifiable ? "Annuler" : "Fermer"}
          </Bouton>
          {modifiable && (
            <Bouton type="submit" taille="sm" disabled={enCours}>
              {enCours ? "Enregistrement…" : "Enregistrer"}
            </Bouton>
          )}
        </>
      }
    >
      <Champ label="Titre" requis erreur={erreurs.titre}>
        {(id) => (
          <input id={id} readOnly={!modifiable} className={CLASSE_SAISIE} value={saisie.titre} maxLength={MAX_TITRE} onChange={(e) => setSaisie((s) => ({ ...s, titre: e.target.value }))} aria-invalid={!!erreurs.titre} />
        )}
      </Champ>
      <Champ label="Type" requis erreur={erreurs.type}>
        {(id) => (
          <>
            <input id={id} readOnly={!modifiable} list="types-document" className={CLASSE_SAISIE} value={saisie.type} maxLength={MAX_TYPE} onChange={(e) => setSaisie((s) => ({ ...s, type: e.target.value }))} aria-invalid={!!erreurs.type} />
            <datalist id="types-document">
              {TYPES_DOCUMENT.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </>
        )}
      </Champ>
      <Champ label="Contenu" requis erreur={erreurs.contenu}>
        {(id) => (
          <textarea id={id} readOnly={!modifiable} rows={10} className={CLASSE_ZONE_TEXTE} value={saisie.contenu} onChange={(e) => setSaisie((s) => ({ ...s, contenu: e.target.value }))} aria-invalid={!!erreurs.contenu} />
        )}
      </Champ>
    </PanneauFormulaire>
  )
}

function DocumentsArchive({ recherche, panneau, setPanneau, etat }: {
  recherche: string
  panneau: Archive | "nouveau" | null
  setPanneau: (p: Archive | "nouveau" | null) => void
  etat: Chargement<Archive[]>
}) {
  const { can } = usePermissions()
  const { donnees, chargement, erreur, recharger, setDonnees } = etat
  const visibles = donnees.filter((a) => contient(`${a.titre} ${a.type} ${a.contenu}`, recherche))
  const suppression = useSuppression<Archive>({
    supprimer: (cibles) => Promise.all(cibles.map((a) => api.archives.supprimer(a.id))),
    succes: () => "Document supprimé",
    apres: (cibles) => setDonnees((l) => l.filter((a) => !cibles.some((c) => c.id === a.id))),
  })

  const colonnes: Colonne<Archive>[] = [
    {
      cle: "titre",
      titre: "Document",
      rendu: (a) => (
        <span className="flex min-w-0 flex-col gap-0.5">
          <b className="truncate text-encre">{a.titre}</b>
          <span className="line-clamp-1 text-[13px] text-gris">{a.contenu}</span>
        </span>
      ),
    },
    { cle: "type", titre: "Type", rendu: (a) => <Etiquette ton="bleu">{a.type}</Etiquette> },
    { cle: "date", titre: "Ajouté le", rendu: (a) => <span className="whitespace-nowrap">{a.created_at ? dateCourte(a.created_at) : "—"}</span> },
    {
      cle: "actions",
      titre: <span className="sr-only">Actions</span>,
      className: "text-right",
      rendu: (a) => (
        <span className="flex justify-end gap-2">
          <BoutonIcone icone={Pencil} label={`${can("archives:update") ? "Modifier" : "Lire"} « ${a.titre} »`} onClick={() => setPanneau(a)} />
          {can("archives:delete") && (
            <BoutonIcone icone={Trash2} danger label={`Supprimer « ${a.titre} »`} onClick={() => suppression.demander(a)} />
          )}
        </span>
      ),
    },
  ]

  return (
    <>
      <EtatListe
        chargement={chargement}
        erreur={erreur}
        onReessayer={recharger}
        estVide={!visibles.length}
        vide={
          <Vide
            icone={FileText}
            titre={recherche ? "Aucun document trouvé" : "Aucun document d'archive"}
            texte="Garde ici les comptes rendus, bilans et rapports du bureau."
          />
        }
      >
        <Tableau colonnes={colonnes} lignes={visibles} cle={(a) => a.id} largeurMin={640} />
      </EtatListe>
      <PanneauDocument
        ouvert={panneau !== null && (panneau === "nouveau" ? can("archives:create") : true)}
        document={panneau === "nouveau" ? null : panneau}
        onFermer={() => setPanneau(null)}
        onEnregistre={(a) => {
          setDonnees((l) => [a, ...l.filter((x) => x.id !== a.id)])
          setPanneau(null)
        }}
      />
      <ConfirmationSuppression titre="Supprimer ce document ?" {...suppression.proprietes} />
    </>
  )
}

/* ------------------------------------------------------------------ page */

export default function PageArchives() {
  const { can } = usePermissions()
  const [vue, setVue] = useState<Vue>("documents")
  const [recherche, setRecherche] = useState("")
  const [panneau, setPanneau] = useState<Archive | "nouveau" | null>(null)

  const lectureActualites = can("news:read")
  const lectureEvenements = can("events:read")
  // Chargées ici pour afficher le nombre de chaque onglet
  const documents = useChargement<Archive[]>(() => api.archives.lister(), [])
  const actualites = useChargement<Actualite[]>(
    () => (lectureActualites ? api.actualites.lister() : Promise.resolve([])),
    [],
    [lectureActualites],
  )
  const evenements = useChargement<Evenement[]>(
    () => (lectureEvenements ? api.evenements.lister() : Promise.resolve([])),
    [],
    [lectureEvenements],
  )

  const onglets = [
    { cle: "documents" as const, label: "Documents", nombre: documents.chargement ? undefined : documents.donnees.length },
    ...(lectureActualites
      ? [
          {
            cle: "actualites" as const,
            label: "Actualités archivées",
            nombre: actualites.chargement ? undefined : actualites.donnees.filter(actualiteArchivee).length,
          },
        ]
      : []),
    ...(lectureEvenements
      ? [
          {
            cle: "evenements" as const,
            label: "Événements passés",
            nombre: evenements.chargement ? undefined : evenements.donnees.filter(evenementPasse).length,
          },
        ]
      : []),
  ]

  return (
    <PageContenus
      codeLecture="archives:read"
      surtitre="Réglages"
      titre="Archives"
      sousTitre="Ce que l'association a publié, vécu et consigné : comptes rendus, bilans, actualités retirées et événements passés."
      actions={
        can("archives:create") && (
          <Bouton
            onClick={() => {
              setVue("documents")
              setPanneau("nouveau")
            }}
          >
            <Plus className="size-[18px]" strokeWidth={2} aria-hidden="true" />
            Nouveau document
          </Bouton>
        )
      }
    >
      <DeclencheurNouveau onDeclencher={() => can("archives:create") && setPanneau("nouveau")} />
      <Carte className="flex flex-col gap-5 p-5 sm:p-[26px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Onglets label="Type d'archive" actif={vue} onChange={setVue} onglets={onglets} />
          <Recherche valeur={recherche} onChange={setRecherche} placeholder="Rechercher dans les archives" className="w-full sm:w-[300px]" />
        </div>
        {vue === "documents" && <DocumentsArchive recherche={recherche} panneau={panneau} setPanneau={setPanneau} etat={documents} />}
        {vue === "actualites" && <ActualitesArchivees recherche={recherche} etat={actualites} />}
        {vue === "evenements" && <EvenementsPasses recherche={recherche} etat={evenements} />}
      </Carte>
    </PageContenus>
  )
}
