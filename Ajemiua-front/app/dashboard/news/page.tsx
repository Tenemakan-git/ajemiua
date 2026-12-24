"use client"

import { api, urlMedia } from "@/lib/api"
import { useCallback, useEffect, useMemo, useState } from "react"
import { Newspaper, Plus, SearchX } from "lucide-react"
import { ConfirmationSuppression, DeclencheurNouveau, useActionContenu, useSuppression } from "@/components/back-office/contenus/actions"
import { ChoixImage, ChoixPdf, type FichierExistant } from "@/components/back-office/contenus/fichiers"
import {
  aideLongueur,
  CarteEditeur,
  ElementListe,
  EtatListe,
  PageContenus,
  VideCompact,
  Vignette,
} from "@/components/back-office/contenus/mise-en-page"
import { ChoixSegmente } from "@/components/back-office/choix-segmente"
import { dateProgrammee, estProgramme, versSaisie } from "@/components/back-office/evenements/outils"
import { erreurProgrammation, Reglage, ReglageProgrammation } from "@/components/back-office/reglage"
import { EtiquetteStatut } from "@/components/back-office/contenus/statut"
import {
  Bouton,
  Carte,
  Champ,
  CLASSE_SAISIE,
  CLASSE_ZONE_TEXTE,
  Etiquette,
  LienBouton,
  Onglets,
  Recherche,
  Vide,
} from "@/components/back-office/ui"
import { useChargement } from "@/hooks/use-chargement"
import { usePermissions } from "@/hooks/use-permissions"
import { useToast } from "@/hooks/use-toast"
import { formater, jourISO } from "@/lib/dates"
import type { Actualite } from "@/types"

const TITRE_MAX = 30
const CATEGORIES = ["Annonce", "Solidarité", "Pratique", "Vie associative"]
const DUREES = [
  { valeur: "jamais", label: "Toujours" },
  { valeur: "7 jours", label: "1 semaine" },
  { valeur: "1 mois", label: "1 mois" },
]
/** Durées d'avant (24 heures, 14 jours) : gardées pour les actualités qui les utilisent encore */
const ANCIENNES_DUREES: Record<string, string> = { "24h": "24 heures", "14 jours": "14 jours" }
type Piece = "aucune" | "pdf" | "lien"
type Onglet = "enLigne" | "programme" | "brouillon" | "archive"

const estBrouillon = (a: Actualite | null) => a?.statut === "brouillon"

interface Formulaire {
  titre: string
  contenu: string
  date: string
  type: string
  duree: string
  piece: Piece
  lien: string
  programmer: boolean
  programme_le: string
  notifier: boolean
}

const vierge = (): Formulaire => ({
  titre: "",
  contenu: "",
  date: jourISO(new Date()),
  type: "Annonce",
  duree: "jamais",
  piece: "aucune",
  lien: "",
  programmer: false,
  programme_le: "",
  notifier: true,
})

const depuis = (a: Actualite): Formulaire => ({
  titre: a.titre ?? "",
  contenu: a.contenu ?? "",
  date: a.date?.slice(0, 10) ?? "",
  type: a.type || "Annonce",
  duree: a.duree || "jamais",
  piece: a.type_resource ?? "aucune",
  lien: a.lien_resource ?? "",
  programmer: estProgramme(a),
  programme_le: estProgramme(a) ? versSaisie(a.programme_le) : "",
  notifier: true,
})

function pdfsExistants(a: Actualite | null): FichierExistant[] {
  if (!a || a.type_resource !== "pdf") return []
  if (a.pdfs?.length)
    return a.pdfs.map((p, i) => ({ nom: `Pièce jointe ${i + 1}`, href: urlMedia(p.fichier_url || p.fichier) }))
  const unique = a.fichier_resource_url || a.fichier_resource
  return unique ? [{ nom: "Pièce jointe", href: urlMedia(unique) }] : []
}

const dateCourte = (iso?: string) => formater(iso, { day: "2-digit", month: "short" }).replace(".", "")

/* ------------------------------------------------------------------ éditeur */

function EditeurActualite({
  actualite,
  cle,
  onEnregistree,
  onSupprimer,
}: {
  actualite: Actualite | null
  cle: number
  onEnregistree: (a: Actualite) => void
  onSupprimer: (a: Actualite) => void
}) {
  const { can } = usePermissions()
  const { toast } = useToast()
  const { enCours, executer } = useActionContenu()
  const [f, setF] = useState<Formulaire>(vierge)
  const [image, setImage] = useState<File | null>(null)
  const [pdfs, setPdfs] = useState<File[]>([])
  const [erreurs, setErreurs] = useState<Partial<Record<keyof Formulaire | "image" | "pdfs", string>>>({})

  useEffect(() => {
    setF(actualite ? depuis(actualite) : vierge())
    setImage(null)
    setPdfs([])
    setErreurs({})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actualite?.id, cle])

  const edition = !!actualite
  const modifiable = edition ? can("news:update") : can("news:create")
  const existants = pdfsExistants(actualite)
  const longueur = aideLongueur(f.titre, TITRE_MAX)
  const maj = <K extends keyof Formulaire>(cleChamp: K, valeur: Formulaire[K]) => {
    setF((p) => ({ ...p, [cleChamp]: valeur }))
    setErreurs((p) => ({ ...p, [cleChamp]: undefined }))
  }
  const categories = !f.type || CATEGORIES.includes(f.type) ? CATEGORIES : [...CATEGORIES, f.type]
  const durees = ANCIENNES_DUREES[f.duree] ? [...DUREES, { valeur: f.duree, label: ANCIENNES_DUREES[f.duree] }] : DUREES
  const enLigne = !!actualite && !estBrouillon(actualite) && !actualite.archived && !estProgramme(actualite)
  const renvoyerNotification = async () => {
    if (!actualite) return
    const r = await executer(() => api.actualites.notifier(actualite.id), "Notification envoyée aux membres")
    if (r.ok) onEnregistree(r.valeur)
  }

  const valider = () => {
    const e: typeof erreurs = {}
    if (!f.titre.trim()) e.titre = "Le titre est requis."
    else if (longueur.erreur) e.titre = longueur.erreur
    if (!f.contenu.trim()) e.contenu = "Le texte est requis."
    if (!f.date) e.date = "La date est requise."
    if (!edition && !image) e.image = "Ajoute une image."
    if (f.piece === "lien" && !/^https?:\/\/\S+\.\S+/i.test(f.lien.trim()))
      e.lien = "Indique une adresse complète, qui commence par https://"
    if (f.piece === "pdf" && pdfs.length === 0 && !(actualite?.type_resource === "pdf" && existants.length))
      e.pdfs = "Ajoute au moins un PDF."
    e.programme_le = erreurProgrammation(f.programmer, f.programme_le)
    setErreurs(e)
    return !Object.values(e).some(Boolean)
  }

  const brouillonActuel = !edition || estBrouillon(actualite)
  const programmee = estProgramme(actualite)
  const avantPublication = brouillonActuel || programmee

  const enregistrer = async (statut: "brouillon" | "publie" = "publie") => {
    if (!modifiable || !valider()) return
    const fd = new FormData()
    fd.append("statut", statut)
    fd.append("titre", f.titre.trim())
    fd.append("contenu", f.contenu.trim())
    fd.append("date", f.date)
    fd.append("type", f.type)
    fd.append("duree", f.duree)
    if (avantPublication) {
      fd.append("programme_le", f.programmer ? f.programme_le : "")
      fd.append("notifier", String(f.notifier))
    }
    if (image) fd.append("media", image)
    // La pièce jointe n'est envoyée que si elle change : l'API redemande les PDF dès qu'on envoie type_resource=pdf
    if (f.piece === "lien") {
      fd.append("type_resource", "lien")
      fd.append("lien_resource", f.lien.trim())
    } else if (f.piece === "pdf" && pdfs.length) {
      fd.append("type_resource", "pdf")
      if (edition) fd.append("lien_resource", "")
      pdfs.forEach((p) => fd.append("fichiers_resource", p))
    } else if (f.piece === "aucune" && actualite?.type_resource) {
      fd.append("type_resource", "")
      fd.append("lien_resource", "")
    }
    const r = await executer(
      () => (actualite ? api.actualites.modifier(actualite.id, fd) : api.actualites.creer(fd)),
      statut === "brouillon" ? "Brouillon enregistré" : f.programmer ? "Mise en ligne programmée" : avantPublication ? "Actualité publiée" : "Actualité enregistrée",
    )
    if (r.ok) onEnregistree(r.valeur)
  }

  const basculerArchive = async () => {
    if (!actualite) return
    const fd = new FormData()
    fd.append("archived", actualite.archived ? "false" : "true")
    const r = await executer(
      () => api.actualites.modifier(actualite.id, fd),
      actualite.archived ? undefined : "Actualité archivée",
    )
    if (!r.ok) return
    if (actualite.archived && r.valeur.archived)
      toast({
        title: "Toujours archivée",
        description: "Sa durée d'affichage est dépassée : choisis « Toujours » dans « Rester affichée », puis enregistre.",
      })
    else if (actualite.archived) toast({ title: "Actualité remise en ligne" })
    onEnregistree(r.valeur)
  }

  if (!edition && !can("news:create")) {
    return (
      <Vide
        icone={Newspaper}
        titre="Choisis une actualité"
        texte="Sélectionne une actualité dans la liste pour la consulter."
        className="flex-[999_1_560px]"
      />
    )
  }

  return (
    <CarteEditeur
      titre={edition ? "Modifier l'actualité" : "Nouvelle actualité"}
      cle={`${actualite?.id ?? "nouveau"}-${cle}`}
      className="flex-[999_1_560px]"
      lectureSeule={!modifiable}
      onSubmit={() => enregistrer("publie")}
      etiquette={
        actualite &&
        (estBrouillon(actualite) ? (
          <EtiquetteStatut statut="brouillon" point>
            Brouillon : pas encore sur le site
          </EtiquetteStatut>
        ) : actualite.archived ? (
          <EtiquetteStatut statut="archive" point />
        ) : programmee ? (
          <EtiquetteStatut statut="programme" point>
            Programmée le {dateProgrammee(actualite.programme_le)}
          </EtiquetteStatut>
        ) : (
          <EtiquetteStatut statut="enLigne" point>
            {actualite.created_at ? `En ligne depuis le ${dateCourte(actualite.created_at)}` : "En ligne"}
          </EtiquetteStatut>
        ))
      }
      pied={
        <>
          {actualite && can("news:delete") && (
            <Bouton
              variante="discret"
              taille="sm"
              className="text-[#9A2D1F] hover:border-[#9A2D1F]"
              onClick={() => onSupprimer(actualite)}
              disabled={enCours}
            >
              Supprimer
            </Bouton>
          )}
          {actualite && can("news:update") && !estBrouillon(actualite) && (
            <Bouton variante="discret" taille="sm" onClick={basculerArchive} disabled={enCours}>
              {actualite.archived ? "Remettre en ligne" : "Archiver"}
            </Bouton>
          )}
          {actualite && !actualite.archived && !avantPublication && (
            <LienBouton href={`/actualites/${actualite.id}`} target="_blank" variante="discret" taille="sm">
              Aperçu<span className="sr-only"> (nouvel onglet)</span>
            </LienBouton>
          )}
          {modifiable && brouillonActuel && (
            <Bouton variante="discret" taille="sm" onClick={() => enregistrer("brouillon")} disabled={enCours}>
              Enregistrer le brouillon
            </Bouton>
          )}
          {modifiable && (
            <Bouton type="submit" taille="sm" disabled={enCours}>
              {enCours
                ? "Envoi…"
                : brouillonActuel
                  ? f.programmer
                    ? "Programmer"
                    : "Publier"
                  : programmee && !f.programmer
                    ? "Publier maintenant"
                    : "Enregistrer"}
            </Bouton>
          )}
        </>
      }
    >
      <Champ label="Titre" requis erreur={erreurs.titre ?? longueur.erreur} aide={longueur.aide}>
        {(id) => (
          <input
            id={id}
            className={CLASSE_SAISIE}
            value={f.titre}
            onChange={(e) => maj("titre", e.target.value)}
            aria-invalid={!!(erreurs.titre ?? longueur.erreur)}
          />
        )}
      </Champ>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
        <Champ label="Catégorie" requis>
          {(id) => (
            <select id={id} className={CLASSE_SAISIE} value={f.type} onChange={(e) => maj("type", e.target.value)}>
              {categories.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          )}
        </Champ>
        <Champ label="Date" requis erreur={erreurs.date}>
          {(id) => <input id={id} type="date" className={CLASSE_SAISIE} value={f.date} onChange={(e) => maj("date", e.target.value)} />}
        </Champ>
        <Champ label="Rester affichée">
          {(id) => (
            <select id={id} className={CLASSE_SAISIE} value={f.duree} onChange={(e) => maj("duree", e.target.value)}>
              {durees.map((d) => (
                <option key={d.valeur} value={d.valeur}>
                  {d.label}
                </option>
              ))}
            </select>
          )}
        </Champ>
      </div>

      <Champ label="Texte" requis erreur={erreurs.contenu}>
        {(id) => (
          <textarea
            id={id}
            className={CLASSE_ZONE_TEXTE}
            value={f.contenu}
            onChange={(e) => maj("contenu", e.target.value)}
            rows={6}
          />
        )}
      </Champ>

      <div className="flex flex-wrap gap-4">
        <ChoixImage
          label="Image"
          requis={!edition}
          existante={actualite?.media ? urlMedia(actualite.media) : null}
          fichier={image}
          onFichier={setImage}
          erreur={erreurs.image}
          alt="Image de l'actualité"
          className="flex-[1_1_240px]"
        />
        <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-3">
          <ChoixSegmente<Piece>
            legende="Pièce jointe"
            valeur={f.piece}
            onChange={(v) => maj("piece", v)}
            options={[
              { valeur: "aucune", label: "Aucune" },
              { valeur: "pdf", label: "PDF" },
              { valeur: "lien", label: "Lien externe" },
            ]}
          />
          {f.piece === "pdf" && (
            <ChoixPdf
              label="Fichiers PDF"
              multiple
              existants={existants}
              fichiers={pdfs}
              onFichiers={setPdfs}
              erreur={erreurs.pdfs}
            />
          )}
          {f.piece === "lien" && (
            <Champ label="Adresse du lien" requis erreur={erreurs.lien}>
              {(id) => (
                <input
                  id={id}
                  type="url"
                  inputMode="url"
                  placeholder="https://"
                  className={CLASSE_SAISIE}
                  value={f.lien}
                  onChange={(e) => maj("lien", e.target.value)}
                />
              )}
            </Champ>
          )}
        </div>
      </div>

      {avantPublication && (
        <div className="flex flex-col gap-4 border-t border-[#EEF2EF] pt-4">
          <ReglageProgrammation
            actif={f.programmer}
            date={f.programme_le}
            onActif={(v) => maj("programmer", v)}
            onDate={(v) => maj("programme_le", v)}
            erreur={erreurs.programme_le}
            disabled={!modifiable}
          />
          <Reglage
            label="Prévenir les membres"
            aide="Une notification part à la mise en ligne (pas pour un brouillon)."
            actif={f.notifier}
            onChange={(v) => maj("notifier", v)}
            disabled={!modifiable}
          />
        </div>
      )}

      {enLigne && modifiable && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2EF] pt-4">
          <span className="flex min-w-0 flex-[1_1_240px] flex-col gap-0.5">
            <span className="text-sm font-bold text-encre">Envoyer une notification aux membres</span>
            <span className="text-[13px] text-gris">
              {actualite?.notifiee_le
                ? `Déjà envoyée le ${formater(actualite.notifiee_le, { day: "numeric", month: "short" })} : un nouvel envoi est possible.`
                : "Les membres qui ont activé les notifications la recevront sur leur téléphone."}
            </span>
          </span>
          <Bouton variante="discret" taille="sm" onClick={renvoyerNotification} disabled={enCours}>
            {actualite?.notifiee_le ? "Renvoyer" : "Envoyer"}
          </Bouton>
        </div>
      )}
    </CarteEditeur>
  )
}

/* ------------------------------------------------------------------ page */

export default function PageActualites() {
  const { can } = usePermissions()
  const lecture = can("news:read")
  const { donnees, chargement, erreur, recharger } = useChargement<Actualite[]>(
    () => (lecture ? api.actualites.lister() : Promise.resolve([])),
    [],
    [lecture],
  )
  const [onglet, setOnglet] = useState<Onglet>("enLigne")
  const [recherche, setRecherche] = useState("")
  const [selectionId, setSelectionId] = useState<number | null>(null)
  const [demande, setDemande] = useState(0)

  const selection = donnees.find((a) => a.id === selectionId) ?? null

  const triees = useMemo(
    () => [...donnees].sort((a, b) => (b.date || "").localeCompare(a.date || "") || b.id - a.id),
    [donnees],
  )
  const brouillons = triees.filter((a) => estBrouillon(a))
  const programmees = triees.filter((a) => !a.archived && estProgramme(a))
  const enLigne = triees.filter((a) => !a.archived && !estBrouillon(a) && !estProgramme(a))
  const archivees = triees.filter((a) => a.archived && !estBrouillon(a))
  const q = recherche.trim().toLowerCase()
  const visibles = (onglet === "enLigne" ? enLigne : onglet === "programme" ? programmees : onglet === "brouillon" ? brouillons : archivees).filter(
    (a) => !q || `${a.titre} ${a.contenu}`.toLowerCase().includes(q),
  )

  const nouvelle = useCallback(() => {
    setSelectionId(null)
    setDemande((d) => d + 1)
  }, [])

  const suppression = useSuppression<Actualite>({
    supprimer: (cibles) => Promise.all(cibles.map((a) => api.actualites.supprimer(a.id))),
    succes: () => "Actualité supprimée",
    apres: () => {
      setSelectionId(null)
      recharger()
    },
  })

  return (
    <PageContenus
      codeLecture="news:read"
      titre="Actualités"
      actions={
        can("news:create") && (
          <Bouton taille="sm" onClick={nouvelle}>
            <Plus className="size-[17px]" strokeWidth={2} aria-hidden="true" />
            Nouvelle actualité
          </Bouton>
        )
      }
    >
      {can("news:create") && <DeclencheurNouveau onDeclencher={nouvelle} />}

      <div className="flex flex-wrap items-start gap-5">
        <Carte className="flex flex-[1_1_340px] flex-col gap-3 p-4 sm:p-5">
          <Onglets<Onglet>
            label="Filtrer les actualités"
            actif={onglet}
            onChange={setOnglet}
            onglets={[
              { cle: "enLigne", label: "Publiées", nombre: enLigne.length },
              ...(programmees.length || onglet === "programme"
                ? [{ cle: "programme" as const, label: "Programmées", nombre: programmees.length }]
                : []),
              { cle: "brouillon", label: "Brouillons", nombre: brouillons.length },
              { cle: "archive", label: "Archivées", nombre: archivees.length },
            ]}
          />
          <Recherche valeur={recherche} onChange={setRecherche} placeholder="Rechercher une actualité" />
          <EtatListe
            chargement={chargement}
            erreur={erreur}
            onReessayer={recharger}
            estVide={visibles.length === 0}
            vide={
              <VideCompact icone={q ? SearchX : Newspaper}>
                {q
                  ? "Aucune actualité ne correspond à ta recherche."
                  : onglet === "enLigne"
                    ? "Aucune actualité en ligne."
                    : onglet === "programme"
                      ? "Aucune actualité programmée."
                      : onglet === "brouillon"
                      ? "Aucun brouillon."
                      : "Aucune actualité archivée."}
              </VideCompact>
            }
          >
            <ul className="flex flex-col gap-1">
              {visibles.map((a) => (
                <ElementListe
                  key={a.id}
                  actif={a.id === selectionId}
                  onClick={() => {
                    setSelectionId(a.id)
                    setDemande((d) => d + 1)
                  }}
                  debut={<Vignette src={a.media ? urlMedia(a.media) : null} />}
                  titre={a.titre}
                  meta={
                    <>
                      {a.type && <Etiquette ton="bleu">{a.type}</Etiquette>}
                      <span>{dateCourte(a.date)}</span>
                      <EtiquetteStatut statut={estBrouillon(a) ? "brouillon" : a.archived ? "archive" : estProgramme(a) ? "programme" : "enLigne"} />
                    </>
                  }
                />
              ))}
            </ul>
          </EtatListe>
        </Carte>

        <EditeurActualite
          actualite={selection}
          cle={demande}
          onSupprimer={suppression.demander}
          onEnregistree={(a) => {
            setSelectionId(a.id)
            if (estBrouillon(a)) setOnglet("brouillon")
            else if (a.archived) setOnglet("archive")
            else if (estProgramme(a)) setOnglet("programme")
            else setOnglet("enLigne")
            recharger()
          }}
        />
      </div>

      <ConfirmationSuppression
        {...suppression.proprietes}
        titre={`Supprimer « ${suppression.cibles[0]?.titre ?? ""} » ?`}
        description="L'actualité, son image et ses pièces jointes seront supprimées définitivement. Pour la retirer du site sans la perdre, archive-la."
      />
    </PageContenus>
  )
}
