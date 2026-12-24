"use client"

import { api } from "@/lib/api"
import { ChoixSegmente } from "@/components/back-office/choix-segmente"
import { useCallback, useEffect, useMemo, useState } from "react"
import { CalendarPlus, MessageSquareQuote, Plus, SearchX } from "lucide-react"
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
import { formater, jourISO, majuscule } from "@/lib/dates"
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
type Filtre = "calendrier" | "tour" | "passes"

const nomCourt = (type: string) => TYPES.find((t) => t.valeur === type)?.court ?? type

/** Référence telle que l'accueil du site l'affiche */
function reference(type: string, rapporte?: string | null, source?: string | null): string {
  if (type === HADITH) return rapporte ? `Rapporté par ${rapporte}` : ""
  return source || ""
}

/** « Ven. 18 déc. » */
const jourCourt = (iso: string) =>
  majuscule(formater(`${iso}T12:00:00Z`, { weekday: "short", day: "numeric", month: "short" }))
const jourLong = (iso: string) => formater(`${iso}T12:00:00Z`, { weekday: "long", day: "numeric", month: "long" })
const lendemain = (iso: string) => jourISO(new Date(Date.parse(`${iso}T12:00:00Z`) + 86_400_000))

interface Formulaire {
  titre: string
  date: string
  heure: string
  type: string
  arabe: string
  traduction: string
  rapporte: string
  source: string
}

const vierge = (date = ""): Formulaire => ({
  titre: "",
  date,
  heure: "",
  type: VERSET,
  arabe: "",
  traduction: "",
  rapporte: "",
  source: "",
})
const depuis = (r: RappelIslamique): Formulaire => ({
  titre: r.titre ?? "",
  date: r.date_prevue ?? "",
  heure: r.heure_notification ?? "",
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
  dateParDefaut,
  onEnregistre,
  onSupprimer,
}: {
  rappel: RappelIslamique | null
  cle: number
  /** jour proposé pour un nouveau rappel (« Ajouter un jour ») */
  dateParDefaut: string
  onEnregistre: (r: RappelIslamique) => void
  onSupprimer: (r: RappelIslamique) => void
}) {
  const { can } = usePermissions()
  const { enCours, executer } = useActionContenu()
  const [f, setF] = useState<Formulaire>(vierge)
  const [erreurs, setErreurs] = useState<Partial<Record<keyof Formulaire, string>>>({})

  useEffect(() => {
    setF(rappel ? depuis(rappel) : vierge(dateParDefaut))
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
    if (f.titre.trim().length > 80) e.titre = "80 caractères maximum."
    if (f.heure && !f.date) e.date = "Choisis le jour pour programmer l'heure."
    setErreurs(e)
    if (Object.keys(e).length) return

    const fd = new FormData()
    fd.append("titre", f.titre.trim())
    fd.append("date_prevue", f.date)
    fd.append("heure_notification", f.date ? f.heure : "")
    fd.append("type", f.type)
    fd.append("contenu_arabe", f.arabe.trim())
    fd.append("traduction", f.traduction.trim())
    fd.append("rapporter_par", hadith ? f.rapporte.trim() : "")
    fd.append("source", hadith ? "" : f.source.trim())
    const r = await executer(
      () => (rappel ? api.rappels.modifier(rappel.id, fd) : api.rappels.creer(fd)),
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
        titre={f.date ? `Rappel du ${jourLong(f.date)}` : edition ? "Modifier le rappel" : "Nouveau rappel"}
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
        <Champ label="Titre" erreur={erreurs.titre} aide="Par exemple : La patience">
          {(id) => <input id={id} className={CLASSE_SAISIE} value={f.titre} maxLength={80} onChange={(e) => maj("titre", e.target.value)} />}
        </Champ>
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
        <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
          <Champ label="Afficher le" erreur={erreurs.date} aide="Vide : à tour de rôle, les jours sans rappel daté.">
            {(id) => <input id={id} type="date" className={CLASSE_SAISIE} value={f.date} onChange={(e) => maj("date", e.target.value)} />}
          </Champ>
          <Champ label="Heure de la notification" aide="Vide : l'heure réglée dans Paramètres.">
            {(id) => (
              <input
                id={id}
                type="time"
                className={CLASSE_SAISIE}
                value={f.heure}
                disabled={!f.date}
                onChange={(e) => maj("heure", e.target.value)}
              />
            )}
          </Champ>
        </div>
        {!edition && (
          <p className="text-[13px] text-gris">
            {f.date && f.date !== jourISO(new Date())
              ? "Les membres qui ont activé les notifications le recevront le jour prévu."
              : "À la publication, les membres qui ont activé les notifications sont prévenus."}
          </p>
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
    () => (lecture ? api.rappels.lister() : Promise.resolve([])),
    [],
    [lecture],
  )
  const [filtre, setFiltre] = useState<Filtre>("calendrier")
  const [dateProposee, setDateProposee] = useState("")
  const [recherche, setRecherche] = useState("")
  const [selectionId, setSelectionId] = useState<number | null>(null)
  const [demande, setDemande] = useState(0)

  const selection = donnees.find((r) => r.id === selectionId) ?? null
  const ouvrir = useCallback((id: number | null, date = "") => {
    setSelectionId(id)
    setDateProposee(date)
    setDemande((d) => d + 1)
  }, [])
  const nouveau = useCallback(() => ouvrir(null), [ouvrir])

  const aujourdhui = jourISO(new Date())
  const calendrier = useMemo(
    () => donnees.filter((r) => r.date_prevue && r.date_prevue >= aujourdhui).sort((a, b) => a.date_prevue!.localeCompare(b.date_prevue!)),
    [donnees, aujourdhui],
  )
  const passes = useMemo(
    () => donnees.filter((r) => r.date_prevue && r.date_prevue < aujourdhui).sort((a, b) => b.date_prevue!.localeCompare(a.date_prevue!)),
    [donnees, aujourdhui],
  )
  const aTourDeRole = useMemo(
    () => donnees.filter((r) => !r.date_prevue).sort((a, b) => (b.created_at || "").localeCompare(a.created_at || "") || b.id - a.id),
    [donnees],
  )
  const dernierJour = calendrier.at(-1)?.date_prevue
  // « Ajouter un jour » : le premier jour libre après le dernier rappel daté
  const jourLibre = useMemo(() => {
    const pris = new Set(calendrier.map((r) => r.date_prevue))
    let j = aujourdhui
    while (pris.has(j)) j = lendemain(j)
    return j
  }, [calendrier, aujourdhui])
  const q = recherche.trim().toLowerCase()
  const visibles = (filtre === "calendrier" ? calendrier : filtre === "passes" ? passes : aTourDeRole).filter(
    (r) =>
      !q ||
      `${r.titre ?? ""} ${r.traduction ?? ""} ${r.contenu_arabe ?? ""} ${r.source ?? ""} ${r.rapporter_par ?? ""}`.toLowerCase().includes(q),
  )

  const suppression = useSuppression<RappelIslamique>({
    supprimer: (cibles) => Promise.all(cibles.map((r) => api.rappels.supprimer(r.id))),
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
      sousTitre="Un rappel par jour, affiché sur l'accueil et envoyé en notification. Les jours sans rappel daté reprennent, à tour de rôle, ceux sans date."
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
              { cle: "calendrier", label: "Calendrier", nombre: calendrier.length },
              { cle: "tour", label: "À tour de rôle", nombre: aTourDeRole.length },
              { cle: "passes", label: "Passés", nombre: passes.length },
            ]}
          />
          {filtre === "calendrier" && (
            <p className="text-[13px] text-gris">
              {dernierJour
                ? `Rien de prévu après le ${formater(`${dernierJour}T12:00:00Z`, { day: "numeric", month: "long" })}.`
                : "Aucun jour programmé."}
            </p>
          )}
          <Recherche valeur={recherche} onChange={setRecherche} placeholder="Rechercher un rappel" />
          <EtatListe
            chargement={chargement}
            erreur={erreur}
            onReessayer={recharger}
            estVide={visibles.length === 0}
            vide={
              <VideCompact icone={q ? SearchX : MessageSquareQuote}>
                {q
                  ? "Aucun rappel ne correspond à ta recherche."
                  : filtre === "calendrier"
                    ? "Aucun rappel daté à venir."
                    : filtre === "passes"
                      ? "Aucun rappel passé."
                      : "Aucun rappel sans date."}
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
                    debut={
                      <span className="w-[74px] flex-none text-[13px] font-bold text-surtitre">
                        {r.date_prevue ? jourCourt(r.date_prevue) : nomCourt(r.type)}
                      </span>
                    }
                    titre={
                      r.titre?.trim() ? (
                        r.titre
                      ) : r.traduction?.trim() ? (
                        r.traduction
                      ) : (
                        <span dir="rtl" lang="ar" className="block font-arabic text-lg font-normal">
                          {r.contenu_arabe}
                        </span>
                      )
                    }
                    meta={
                      ref || r.date_prevue ? (
                        <span>
                          {[ref, r.date_prevue && r.date_prevue >= aujourdhui ? `Programmé${r.heure_notification ? ` · ${r.heure_notification}` : ""}` : ""]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      ) : undefined
                    }
                  />
                )
              })}
            </ul>
          </EtatListe>
          {filtre === "calendrier" && can("reminders:create") && (
            <Bouton variante="discret" taille="sm" className="self-start" onClick={() => ouvrir(null, jourLibre)}>
              <CalendarPlus className="size-[17px]" strokeWidth={1.9} aria-hidden="true" />
              Ajouter un jour
            </Bouton>
          )}
        </Carte>

        <div className="flex min-w-0 flex-[999_1_560px] flex-wrap items-start gap-5">
          <EditeurRappel
            rappel={selection}
            cle={demande}
            dateParDefaut={dateProposee}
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
