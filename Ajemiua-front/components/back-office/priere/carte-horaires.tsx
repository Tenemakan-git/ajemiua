"use client"

import { useEffect, useMemo, useState } from "react"
import { CalendarClock, Pencil, Plus, Trash2 } from "lucide-react"
import {
  Bouton,
  BoutonIcone,
  CLASSE_SAISIE,
  Carte,
  Champ,
  Etiquette,
  Interrupteur,
  MessageErreur,
  Onglets,
  Squelette,
  Tableau,
  TitreCarte,
  Vide,
  type Colonne,
} from "@/components/back-office/ui"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useChargement } from "@/hooks/use-chargement"
import { usePermissions } from "@/hooks/use-permissions"
import { useToast } from "@/hooks/use-toast"
import { PriereService, type HorairesSaisis } from "@/lib/api/priere"
import { FUSEAU, dateCourte, jourISO } from "@/lib/dates"
import { PRIERES } from "@/lib/prayer/horaires"
import { cn } from "@/lib/utils"
import type { PrayerTimeConfig } from "@/types"

type Selection = number | "nouvelle" | null
type Vue = "grille" | "historique"

const hhmm = (v?: string) => (v ? v.slice(0, 5) : "")

function saisieDepuis(g: PrayerTimeConfig): HorairesSaisis {
  return {
    city: g.city,
    country: g.country,
    timezone: g.timezone,
    effective_date: g.effective_date,
    fajr: hhmm(g.fajr),
    dhuhr: hhmm(g.dhuhr),
    asr: hhmm(g.asr),
    maghrib: hhmm(g.maghrib),
    isha: hhmm(g.isha),
    is_active: Boolean(g.is_active),
  }
}

/** Nouvelle grille : on repart des heures de la grille de référence s'il y en a une */
function saisieNouvelle(reference?: PrayerTimeConfig): HorairesSaisis {
  const base = reference ? saisieDepuis(reference) : null
  return {
    city: base?.city ?? "Abidjan",
    country: base?.country ?? "Côte d'Ivoire",
    timezone: base?.timezone ?? FUSEAU,
    effective_date: jourISO(new Date()),
    fajr: base?.fajr ?? "",
    dhuhr: base?.dhuhr ?? "",
    asr: base?.asr ?? "",
    maghrib: base?.maghrib ?? "",
    isha: base?.isha ?? "",
    is_active: true,
  }
}

/** Grille en vigueur = la plus récente des grilles actives (comme /api/prayer-times/current/) */
function enVigueur(grilles: PrayerTimeConfig[]): PrayerTimeConfig | undefined {
  return grilles.find((g) => g.is_active)
}

function StatutGrille({ grille, active }: { grille: PrayerTimeConfig; active?: PrayerTimeConfig }) {
  if (grille.id === active?.id) return <Etiquette ton="ok" point>En vigueur</Etiquette>
  if (grille.is_active) return <Etiquette ton="bleu">Active</Etiquette>
  return <Etiquette ton="gris">Masquée</Etiquette>
}

/** Carte « Horaires des prières » : édition d'une grille et historique de toutes les grilles */
export function CarteHoraires() {
  const { can } = usePermissions()
  const { toast } = useToast()
  const peutCreer = can("prayer_times:create")
  const peutModifier = can("prayer_times:update")
  const peutSupprimer = can("prayer_times:delete")

  const { donnees: grilles, chargement, erreur, recharger } = useChargement<PrayerTimeConfig[]>(
    () => PriereService.listerHoraires(),
    [],
  )
  const active = useMemo(() => enVigueur(grilles), [grilles])

  const [vue, setVue] = useState<Vue>("grille")
  const [selection, setSelection] = useState<Selection>(null)
  const [saisie, setSaisie] = useState<HorairesSaisis>(() => saisieNouvelle())
  const [envoi, setEnvoi] = useState(false)
  const [aSupprimer, setASupprimer] = useState<PrayerTimeConfig | null>(null)
  const [suppression, setSuppression] = useState(false)

  const grille = typeof selection === "number" ? grilles.find((g) => g.id === selection) : undefined
  const nouvelle = selection === "nouvelle"
  const modifiable = nouvelle ? peutCreer : !!grille && peutModifier

  function choisir(cible: Selection) {
    setSelection(cible)
    if (cible === "nouvelle") setSaisie(saisieNouvelle(active ?? grilles[0]))
    else {
      const g = grilles.find((x) => x.id === cible)
      if (g) setSaisie(saisieDepuis(g))
    }
  }

  // Au chargement : la grille en vigueur, sinon la plus récente, sinon une nouvelle
  useEffect(() => {
    if (chargement) return
    if (typeof selection === "number" && grilles.some((g) => g.id === selection)) {
      choisir(selection)
      return
    }
    if (selection === "nouvelle") return
    const defaut = active ?? grilles[0]
    if (defaut) choisir(defaut.id)
    else if (peutCreer) choisir("nouvelle")
    else setSelection(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chargement, grilles])

  const changer = <K extends keyof HorairesSaisis>(cle: K, valeur: HorairesSaisis[K]) =>
    setSaisie((s) => ({ ...s, [cle]: valeur }))

  async function enregistrer() {
    if (!modifiable) return
    const manquante = PRIERES.find((p) => !saisie[p.cle])
    if (manquante) {
      toast({ title: "Horaire manquant", description: `Indiquez l'heure de ${manquante.nom}.`, variant: "destructive" })
      return
    }
    setEnvoi(true)
    try {
      const enregistree = await PriereService.enregistrerHoraires(saisie, nouvelle ? undefined : grille?.id)
      toast({ title: nouvelle ? "Grille créée" : "Horaires enregistrés" })
      setSelection(enregistree.id)
      await recharger()
    } catch (e) {
      toast({ title: "Enregistrement impossible", description: (e as Error).message, variant: "destructive" })
    } finally {
      setEnvoi(false)
    }
  }

  async function supprimer() {
    if (!aSupprimer) return
    setSuppression(true)
    try {
      await PriereService.supprimerHoraires(aSupprimer.id)
      toast({ title: "Grille supprimée" })
      if (selection === aSupprimer.id) setSelection(null)
      setASupprimer(null)
      await recharger()
    } catch (e) {
      toast({ title: "Suppression impossible", description: (e as Error).message, variant: "destructive" })
    } finally {
      setSuppression(false)
    }
  }

  const colonnes: Colonne<PrayerTimeConfig>[] = [
    {
      cle: "date",
      titre: "En vigueur dès",
      rendu: (g) => <b className="whitespace-nowrap text-encre">{dateCourte(g.effective_date)}</b>,
    },
    { cle: "ville", titre: "Ville", rendu: (g) => g.city },
    ...PRIERES.map((p) => ({
      cle: p.cle,
      titre: p.nom,
      rendu: (g: PrayerTimeConfig) => <span className="tabular-nums">{hhmm(g[p.cle])}</span>,
    })),
    { cle: "statut", titre: "Statut", rendu: (g) => <StatutGrille grille={g} active={active} /> },
    {
      cle: "actions",
      titre: <span className="sr-only">Actions</span>,
      className: "text-right",
      rendu: (g) => (
        <span className="flex justify-end gap-2">
          <BoutonIcone
            icone={Pencil}
            label={`${peutModifier ? "Modifier" : "Voir"} la grille du ${dateCourte(g.effective_date)}`}
            onClick={() => {
              choisir(g.id)
              setVue("grille")
            }}
          />
          {peutSupprimer && (
            <BoutonIcone
              icone={Trash2}
              danger
              label={`Supprimer la grille du ${dateCourte(g.effective_date)}`}
              onClick={() => setASupprimer(g)}
            />
          )}
        </span>
      ),
    },
  ]

  return (
    <Carte className="flex flex-[999_1_560px] flex-col gap-5 p-5 sm:p-[26px]">
      <TitreCarte
        titre="Horaires des prières"
        action={
          <Onglets
            label="Affichage des horaires"
            actif={vue}
            onChange={setVue}
            onglets={[
              { cle: "grille", label: nouvelle ? "Nouvelle grille" : "Grille" },
              { cle: "historique", label: "Historique", nombre: grilles.length },
            ]}
          />
        }
        className="items-center"
      />

      {erreur ? (
        <MessageErreur onReessayer={recharger}>{erreur}</MessageErreur>
      ) : chargement ? (
        <Squelette lignes={5} />
      ) : vue === "historique" ? (
        <Tableau
          colonnes={colonnes}
          lignes={grilles}
          cle={(g) => g.id}
          largeurMin={820}
          vide={
            <Vide icone={CalendarClock} titre="Aucune grille" texte="Les grilles d'horaires créées apparaîtront ici." />
          }
        />
      ) : selection === null ? (
        <Vide icone={CalendarClock} titre="Aucune grille d'horaires" texte="Aucun horaire n'est encore publié sur le site." />
      ) : (
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault()
            enregistrer()
          }}
        >
          <div className="flex flex-wrap items-center gap-2.5 text-sm text-gris">
            {nouvelle ? (
              <Etiquette ton="bleu">Nouvelle grille</Etiquette>
            ) : (
              grille && (
                <>
                  <StatutGrille grille={grille} active={active} />
                  <span>Applicable à partir du {dateCourte(grille.effective_date)}</span>
                </>
              )
            )}
            {peutCreer && !nouvelle && (
              <Bouton variante="discret" taille="sm" className="ml-auto min-h-10 px-4" onClick={() => choisir("nouvelle")}>
                <Plus className="size-[17px]" strokeWidth={2} aria-hidden="true" />
                Nouvelle grille
              </Bouton>
            )}
          </div>

          <ul className="overflow-hidden rounded-2xl border border-trait">
            {PRIERES.map((p) => (
              <li
                key={p.cle}
                className="flex items-center gap-4 border-t border-[#EEF2EF] px-4 py-3 first:border-t-0 sm:px-5"
              >
                <label htmlFor={`heure-${p.cle}`} className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
                  <b className="text-[15px] text-encre">{p.nom}</b>
                  <span lang="ar" dir="rtl" className="font-arabic text-lg text-gris">
                    {p.arabe}
                  </span>
                </label>
                <input
                  id={`heure-${p.cle}`}
                  type="time"
                  required
                  value={saisie[p.cle]}
                  disabled={!modifiable}
                  onChange={(e) => changer(p.cle, e.target.value)}
                  className={cn(CLASSE_SAISIE, "min-h-11 w-[132px] flex-none tabular-nums")}
                />
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-4">
            <Champ label="Applicable à partir du" requis>
              {(id) => (
                <input
                  id={id}
                  type="date"
                  required
                  value={saisie.effective_date}
                  disabled={!modifiable}
                  onChange={(e) => changer("effective_date", e.target.value)}
                  className={CLASSE_SAISIE}
                />
              )}
            </Champ>
            <Champ label="Ville">
              {(id) => (
                <input
                  id={id}
                  value={saisie.city}
                  maxLength={120}
                  disabled={!modifiable}
                  onChange={(e) => changer("city", e.target.value)}
                  className={CLASSE_SAISIE}
                />
              )}
            </Champ>
            <Champ label="Pays">
              {(id) => (
                <input
                  id={id}
                  value={saisie.country}
                  maxLength={120}
                  disabled={!modifiable}
                  onChange={(e) => changer("country", e.target.value)}
                  className={CLASSE_SAISIE}
                />
              )}
            </Champ>
            <Champ label="Fuseau horaire" aide="Par exemple Africa/Abidjan">
              {(id) => (
                <input
                  id={id}
                  value={saisie.timezone}
                  maxLength={64}
                  disabled={!modifiable}
                  onChange={(e) => changer("timezone", e.target.value)}
                  className={CLASSE_SAISIE}
                />
              )}
            </Champ>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-brume px-4 py-3">
            <Interrupteur
              actif={saisie.is_active}
              onChange={(v) => changer("is_active", v)}
              label="Grille active"
              disabled={!modifiable}
            />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-sm">
              <b className="text-encre">{saisie.is_active ? "Active" : "Masquée"}</b>
              <span className="text-[13px] text-gris">
                {saisie.is_active
                  ? nouvelle
                    ? "La grille active la plus récente s'affiche sur le site ; les membres abonnés reçoivent une notification."
                    : "La grille active la plus récente s'affiche sur le site."
                  : "Cette grille n'est pas affichée sur le site."}
              </span>
            </span>
          </div>

          {(modifiable || (grille && peutSupprimer)) && (
            <div className="flex flex-wrap justify-end gap-2.5">
              {nouvelle && (active ?? grilles[0]) && (
                <Bouton variante="discret" taille="sm" onClick={() => choisir((active ?? grilles[0]).id)}>
                  Annuler
                </Bouton>
              )}
              {grille && peutSupprimer && (
                <Bouton
                  variante="discret"
                  taille="sm"
                  className="text-[#9A2D1F] hover:border-[#9A2D1F]"
                  onClick={() => setASupprimer(grille)}
                >
                  Supprimer
                </Bouton>
              )}
              {modifiable && (
                <Bouton type="submit" taille="sm" disabled={envoi}>
                  {envoi ? "Enregistrement…" : nouvelle ? "Créer la grille" : "Enregistrer les horaires"}
                </Bouton>
              )}
            </div>
          )}
        </form>
      )}

      <ConfirmDialog
        open={!!aSupprimer}
        onOpenChange={(o) => !o && setASupprimer(null)}
        title="Supprimer cette grille ?"
        description={
          aSupprimer
            ? `La grille applicable à partir du ${dateCourte(aSupprimer.effective_date)} sera définitivement supprimée.`
            : undefined
        }
        confirmText="Supprimer"
        confirmClassName="bg-[#9A2D1F] text-white hover:bg-[#7A2418]"
        isLoading={suppression}
        onConfirm={supprimer}
      />
    </Carte>
  )
}
