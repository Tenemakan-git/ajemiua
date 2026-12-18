"use client"

import { ChoixSegmente } from "@/components/back-office/choix-segmente"
import { useCallback, useEffect, useMemo, useState } from "react"
import { MessageSquareQuote, Plus, SearchX } from "lucide-react"
import { ConfirmationSuppression, DeclencheurNouveau, useActionContenu, useSuppression } from "@/components/back-office/contenus/actions"
import {
  CarteEditeur,
  ElementListe,
  EtatListe,
  PageContenus,
  VideCompact,
} from "@/components/back-office/contenus/mise-en-page"
import { Bouton, Carte, Champ, CLASSE_ZONE_TEXTE, CLASSE_SAISIE, Onglets, Recherche, Vide } from "@/components/back-office/ui"
import { useChargement } from "@/hooks/use-chargement"
import { usePermissions } from "@/hooks/use-permissions"
import { DataService } from "@/lib/api/data"
import { cn } from "@/lib/utils"
import type { RappelIslamique } from "@/types"

const VERSET = "Verset Coranique"
const HADITH = "Hadith"
const DOUA = "Doua"
const TYPES = [
  { valeur: VERSET, label: "Verset coranique", court: "Verset" },
  { valeur: HADITH, label: "Hadith", court: "Hadith" },
  { valeur: DOUA, label: "Doua", court: "Doua" },
]
type Filtre = "tous" | typeof VERSET | typeof HADITH | typeof DOUA

const nomCourt = (type: string) => TYPES.find((t) => t.valeur === type)?.court ?? type

/** Référence telle que l'accueil du site l'affiche */
function reference(type: string, rapporte?: string | null, source?: string | null): string {
  if (type === HADITH) return rapporte ? `Rapporté par ${rapporte}` : ""
  return source || ""
}

interface Formulaire {
  type: string
  arabe: string
  traduction: string
  rapporte: string
  source: string
}

const vierge = (): Formulaire => ({ type: VERSET, arabe: "", traduction: "", rapporte: "", source: "" })
const depuis = (r: RappelIslamique): Formulaire => ({
  type: r.type || VERSET,
  arabe: r.contenu_arabe ?? "",
  traduction: r.traduction ?? "",
  rapporte: r.rapporter_par ?? "",
  source: r.source ?? "",
})

/* ------------------------------------------------------------------ aperçu */

function ApercuRappel({ f }: { f: Formulaire }) {
  const ref = reference(f.type, f.rapporte.trim(), f.source.trim())
  const vide = !f.arabe.trim() && !f.traduction.trim()
  return (
    <section aria-label="Aperçu sur le site" className="flex min-w-0 flex-[1_1_300px] flex-col gap-3">
      <span className="text-[13px] font-bold uppercase tracking-[.08em] text-gris">Aperçu sur le site</span>
      <div className="flex flex-col gap-3.5 rounded-[14px] bg-[linear-gradient(180deg,#8A5A2B,#6E4520)] px-7 py-8 text-center text-[#FBF3E4] shadow-[inset_0_0_0_6px_#5A381A,0_24px_40px_rgba(60,35,10,.28)]">
        {vide ? (
          <span className="font-serif text-lg italic text-[#F1D9A8]">Le texte du rappel s&apos;affichera ici.</span>
        ) : (
          <>
            {f.arabe.trim() && (
              <span dir="rtl" lang="ar" className="font-arabic text-[26px] leading-[1.8]">
                {f.arabe.trim()}
              </span>
            )}
            {f.traduction.trim() && (
              <span className="font-serif text-lg italic leading-normal">« {f.traduction.trim()} »</span>
            )}
          </>
        )}
        {ref && <span className="text-xs font-bold uppercase tracking-[.12em] text-[#F1D9A8]">{ref}</span>}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ éditeur */

function EditeurRappel({
  rappel,
  cle,
  onEnregistre,
  onSupprimer,
}: {
  rappel: RappelIslamique | null
  cle: number
  onEnregistre: (r: RappelIslamique) => void
  onSupprimer: (r: RappelIslamique) => void
}) {
  const { can } = usePermissions()
  const { enCours, executer } = useActionContenu()
  const [f, setF] = useState<Formulaire>(vierge)
  const [erreurs, setErreurs] = useState<Partial<Record<keyof Formulaire, string>>>({})

  useEffect(() => {
    setF(rappel ? depuis(rappel) : vierge())
    setErreurs({})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rappel?.id, cle])

  const edition = !!rappel
  const modifiable = edition ? can("reminders:update") : can("reminders:create")
  const maj = <K extends keyof Formulaire>(k: K, v: Formulaire[K]) => setF((p) => ({ ...p, [k]: v }))
  const types = TYPES.some((t) => t.valeur === f.type) ? TYPES : [...TYPES, { valeur: f.type, label: f.type, court: f.type }]
  const hadith = f.type === HADITH

  const enregistrer = async () => {
    if (!modifiable) return
    const e: typeof erreurs = {}
    if (!f.arabe.trim()) e.arabe = "Le texte arabe est requis."
    if (hadith && !f.rapporte.trim()) e.rapporte = "Indique le rapporteur."
    if (hadith && f.rapporte.trim().length > 50) e.rapporte = "50 caractères maximum."
    if (f.type === VERSET && !f.source.trim()) e.source = "Indique la sourate et le verset."
    if (!hadith && f.source.trim().length > 100) e.source = "100 caractères maximum."
    setErreurs(e)
    if (Object.keys(e).length) return

    const fd = new FormData()
    fd.append("type", f.type)
    fd.append("contenu_arabe", f.arabe.trim())
    fd.append("traduction", f.traduction.trim())
    fd.append("rapporter_par", hadith ? f.rapporte.trim() : "")
    fd.append("source", hadith ? "" : f.source.trim())
    const r = await executer(
      () => (rappel ? DataService.updateRappelIslamique(rappel.id, fd) : DataService.createRappelIslamique(fd)),
      edition ? "Rappel enregistré" : "Rappel publié",
    )
    if (r.ok) onEnregistre(r.valeur)
  }

  if (!edition && !can("reminders:create")) {
    return (
      <Vide
        icone={MessageSquareQuote}
        titre="Choisis un rappel"
        texte="Sélectionne un rappel dans la liste pour le consulter."
        className="flex-[999_1_520px]"
      />
    )
  }

  return (
    <>
      <CarteEditeur
        titre={edition ? "Modifier le rappel" : "Nouveau rappel"}
        cle={`${rappel?.id ?? "nouveau"}-${cle}`}
        className="flex-[999_1_520px]"
        lectureSeule={!modifiable}
        onSubmit={enregistrer}
        pied={
          <>
            {rappel && can("reminders:delete") && (
              <Bouton
                variante="discret"
                taille="sm"
                className="text-[#9A2D1F] hover:border-[#9A2D1F]"
                onClick={() => onSupprimer(rappel)}
                disabled={enCours}
              >
                Supprimer
              </Bouton>
            )}
            {modifiable && (
              <Bouton type="submit" taille="sm" disabled={enCours}>
                {enCours ? "Envoi…" : edition ? "Enregistrer" : "Publier"}
              </Bouton>
            )}
          </>
        }
      >
        <Champ label="Texte arabe" requis erreur={erreurs.arabe}>
          {(id) => (
            <textarea
              id={id}
              dir="rtl"
              lang="ar"
              className={cn(CLASSE_ZONE_TEXTE, "min-h-[90px] font-arabic text-[26px] leading-[1.8]")}
              value={f.arabe}
              onChange={(e) => maj("arabe", e.target.value)}
            />
          )}
        </Champ>
        <Champ label="Traduction ou explication">
          {(id) => (
            <textarea
              id={id}
              className={cn(CLASSE_ZONE_TEXTE, "min-h-[90px]")}
              value={f.traduction}
              onChange={(e) => maj("traduction", e.target.value)}
            />
          )}
        </Champ>
        <ChoixSegmente
          legende="Type"
          valeur={f.type}
          onChange={(v) => maj("type", v)}
          options={types.map(({ valeur, label }) => ({ valeur, label }))}
        />
        {hadith ? (
          <Champ label="Rapporté par" requis erreur={erreurs.rapporte} aide="Par exemple : Al-Bukhari et Muslim">
            {(id) => <input id={id} className={CLASSE_SAISIE} value={f.rapporte} onChange={(e) => maj("rapporte", e.target.value)} />}
          </Champ>
        ) : (
          <Champ
            label="Source"
            requis={f.type === VERSET}
            erreur={erreurs.source}
            aide={f.type === VERSET ? "Par exemple : Sourate Al-Kahf (18), verset 10" : undefined}
          >
            {(id) => <input id={id} className={CLASSE_SAISIE} value={f.source} onChange={(e) => maj("source", e.target.value)} />}
          </Champ>
        )}
        {!edition && (
          <p className="text-[13px] text-gris">À la publication, les membres qui ont activé les notifications sont prévenus.</p>
        )}
      </CarteEditeur>
      <ApercuRappel f={f} />
    </>
  )
}

/* ------------------------------------------------------------------ page */

export default function PageRappels() {
  const { can } = usePermissions()
  const lecture = can("reminders:read")
  const { donnees, chargement, erreur, recharger } = useChargement<RappelIslamique[]>(
    () => (lecture ? DataService.getRappelsIslamiques() : Promise.resolve([])),
    [],
    [lecture],
  )
  const [filtre, setFiltre] = useState<Filtre>("tous")
  const [recherche, setRecherche] = useState("")
  const [selectionId, setSelectionId] = useState<number | null>(null)
  const [demande, setDemande] = useState(0)

  const selection = donnees.find((r) => r.id === selectionId) ?? null
  const ouvrir = useCallback((id: number | null) => {
    setSelectionId(id)
    setDemande((d) => d + 1)
  }, [])
  const nouveau = useCallback(() => ouvrir(null), [ouvrir])

  const tries = useMemo(
    () => [...donnees].sort((a, b) => (b.created_at || "").localeCompare(a.created_at || "") || b.id - a.id),
    [donnees],
  )
  const compte = (t: string) => tries.filter((r) => r.type === t).length
  const q = recherche.trim().toLowerCase()
  const visibles = tries
    .filter((r) => filtre === "tous" || r.type === filtre)
    .filter((r) => !q || `${r.traduction ?? ""} ${r.contenu_arabe ?? ""} ${r.source ?? ""} ${r.rapporter_par ?? ""}`.toLowerCase().includes(q))

  const suppression = useSuppression<RappelIslamique>({
    supprimer: (cibles) => Promise.all(cibles.map((r) => DataService.deleteRappelIslamique(r.id))),
    succes: () => "Rappel supprimé",
    apres: () => {
      setSelectionId(null)
      recharger()
    },
  })

  return (
    <PageContenus
      codeLecture="reminders:read"
      titre="Rappels"
      sousTitre="L'accueil du site affiche chaque jour un rappel différent, à tour de rôle parmi ceux de cette liste."
      actions={
        can("reminders:create") && (
          <Bouton taille="sm" onClick={nouveau}>
            <Plus className="size-[17px]" strokeWidth={2} aria-hidden="true" />
            Nouveau rappel
          </Bouton>
        )
      }
    >
      {can("reminders:create") && <DeclencheurNouveau onDeclencher={nouveau} />}

      <div className="flex flex-wrap items-start gap-5">
        <Carte className="flex flex-[1_1_360px] flex-col gap-3 p-4 sm:p-5">
          <Onglets<Filtre>
            label="Filtrer les rappels"
            actif={filtre}
            onChange={setFiltre}
            onglets={[
              { cle: "tous", label: "Tous", nombre: tries.length },
              { cle: VERSET, label: "Versets", nombre: compte(VERSET) },
              { cle: HADITH, label: "Hadiths", nombre: compte(HADITH) },
              { cle: DOUA, label: "Douas", nombre: compte(DOUA) },
            ]}
          />
          <Recherche valeur={recherche} onChange={setRecherche} placeholder="Rechercher un rappel" />
          <EtatListe
            chargement={chargement}
            erreur={erreur}
            onReessayer={recharger}
            estVide={visibles.length === 0}
            vide={
              <VideCompact icone={q ? SearchX : MessageSquareQuote}>
                {q ? "Aucun rappel ne correspond à ta recherche." : "Aucun rappel pour le moment."}
              </VideCompact>
            }
          >
            <ul className="flex flex-col gap-1">
              {visibles.map((r) => {
                const ref = reference(r.type, r.rapporter_par, r.source)
                return (
                  <ElementListe
                    key={r.id}
                    actif={r.id === selectionId}
                    onClick={() => ouvrir(r.id)}
                    debut={<span className="w-16 flex-none text-[13px] font-bold text-surtitre">{nomCourt(r.type)}</span>}
                    titre={
                      r.traduction?.trim() ? (
                        r.traduction
                      ) : (
                        <span dir="rtl" lang="ar" className="block font-arabic text-lg font-normal">
                          {r.contenu_arabe}
                        </span>
                      )
                    }
                    meta={ref ? <span>{ref}</span> : undefined}
                  />
                )
              })}
            </ul>
          </EtatListe>
        </Carte>

        <div className="flex min-w-0 flex-[999_1_560px] flex-wrap items-start gap-5">
          <EditeurRappel
            rappel={selection}
            cle={demande}
            onSupprimer={suppression.demander}
            onEnregistre={(r) => {
              setSelectionId(r.id)
              recharger()
            }}
          />
        </div>
      </div>

      <ConfirmationSuppression
        {...suppression.proprietes}
        titre="Supprimer ce rappel ?"
        description="Le rappel sera supprimé définitivement et ne s'affichera plus sur l'accueil."
      />
    </PageContenus>
  )
}
