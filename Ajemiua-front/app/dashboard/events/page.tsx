"use client"

import { api } from "@/lib/api"
import { useMemo, useState } from "react"
import { CalendarDays, Info, Lock, Plus, Trash2 } from "lucide-react"
import { PageBureau } from "@/components/back-office/coque-bureau"
import { etatEvenement } from "@/components/back-office/evenements/outils"
import { SuppressionEvenement } from "@/components/back-office/evenements/suppression-evenement"
import { LigneEvenement } from "@/components/back-office/ligne-evenement"
import {
  BoutonIcone,
  CLASSE_SAISIE,
  Carte,
  Etiquette,
  LienBouton,
  MessageErreur,
  Onglets,
  Recherche,
  Squelette,
  Vide,
} from "@/components/back-office/ui"
import { useChargement } from "@/hooks/use-chargement"
import { usePermissions } from "@/hooks/use-permissions"
import { estPasse, parDate } from "@/lib/evenements"
import { estBrouillon } from "@/components/back-office/evenements/outils"
import { cn } from "@/lib/utils"
import type { Evenement } from "@/types"

type Periode = "a-venir" | "passes" | "brouillons" | "archives"

export default function EvenementsBureau() {
  const { can } = usePermissions()
  const peutLire = can("events:read")
  const { donnees, chargement, erreur, recharger, setDonnees } = useChargement<Evenement[]>(
    () => (peutLire ? api.evenements.lister() : Promise.resolve([])),
    [],
    [peutLire],
  )
  const [periode, setPeriode] = useState<Periode>("a-venir")
  const [recherche, setRecherche] = useState("")
  const [type, setType] = useState("")
  const [aSupprimer, setASupprimer] = useState<Evenement | null>(null)

  const publies = useMemo(() => donnees.filter((e) => !estBrouillon(e)), [donnees])
  const brouillons = useMemo(() => donnees.filter(estBrouillon).sort(parDate), [donnees])
  const aVenir = useMemo(() => publies.filter((e) => !estPasse(e)).sort(parDate), [publies])
  const passes = useMemo(
    () => publies.filter((e) => estPasse(e) && e.statut !== "archive").sort((a, b) => parDate(b, a)),
    [publies],
  )
  const archives = useMemo(() => publies.filter((e) => e.statut === "archive").sort((a, b) => parDate(b, a)), [publies])
  const types = useMemo(
    () => [...new Set(donnees.map((e) => e.type?.trim()).filter((t): t is string => !!t))].sort((a, b) => a.localeCompare(b, "fr")),
    [donnees],
  )

  const affiches = useMemo(() => {
    const base =
      periode === "a-venir" ? aVenir : periode === "passes" ? passes : periode === "brouillons" ? brouillons : archives
    const q = recherche.trim().toLowerCase()
    return base.filter(
      (e) =>
        (!type || e.type?.trim() === type) &&
        (!q || [e.titre, e.type, e.intervenant, e.lieu_nom, e.lieu_adresse].filter(Boolean).join(" ").toLowerCase().includes(q)),
    )
  }, [periode, aVenir, passes, brouillons, archives, recherche, type])

  if (!peutLire) {
    return (
      <PageBureau surtitre="Publier" titre="Événements">
        <Vide icone={Lock} titre="Accès refusé" texte="Votre rôle ne permet pas de consulter les événements." />
      </PageBureau>
    )
  }

  return (
    <PageBureau
      surtitre="Publier"
      titre="Événements"
      sousTitre="Créez l'événement, suivez les inscriptions et partagez les supports après la séance."
      actions={
        can("events:create") && (
          <LienBouton href="/dashboard/events/nouveau" taille="sm">
            <Plus className="size-[17px]" strokeWidth={2} aria-hidden="true" />
            Nouvel événement
          </LienBouton>
        )
      }
    >
      <div className="flex flex-wrap items-center gap-3">
        <Onglets<Periode>
          label="Période"
          actif={periode}
          onChange={setPeriode}
          onglets={[
            { cle: "a-venir", label: "À venir", nombre: aVenir.length },
            { cle: "passes", label: "Passés", nombre: passes.length },
            { cle: "brouillons", label: "Brouillons", nombre: brouillons.length },
            { cle: "archives", label: "Archivés", nombre: archives.length },
          ]}
        />
        <div className="flex w-full flex-wrap gap-2.5 md:ml-auto md:w-auto">
          <Recherche
            valeur={recherche}
            onChange={setRecherche}
            placeholder="Rechercher"
            label="Rechercher un événement"
            className="flex-[1_1_200px] md:w-[220px] md:flex-none"
          />
          <select
            aria-label="Filtrer par type"
            value={type}
            onChange={(e) => setType(e.target.value)}
            className={cn(CLASSE_SAISIE, "min-h-11 w-auto flex-[1_1_160px] rounded-full border-trait text-sm md:flex-none")}
          >
            <option value="">Tous les types</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {erreur ? (
        <MessageErreur onReessayer={recharger}>{erreur}</MessageErreur>
      ) : chargement ? (
        <Squelette lignes={5} />
      ) : affiches.length === 0 ? (
        <Vide
          icone={CalendarDays}
          titre={recherche || type ? "Aucun événement ne correspond" : periode === "passes" ? "Aucun événement passé" : periode === "brouillons" ? "Aucun brouillon" : periode === "archives" ? "Aucun événement archivé" : "Aucun événement à venir"}
          texte={recherche || type ? "Essayez un autre mot ou un autre type." : undefined}
          action={
            !recherche && !type && can("events:create") ? (
              <LienBouton href="/dashboard/events/nouveau" taille="sm">
                <Plus className="size-[17px]" strokeWidth={2} aria-hidden="true" />
                Nouvel événement
              </LienBouton>
            ) : undefined
          }
        />
      ) : (
        <Carte className="px-4 py-1 sm:px-6">
          <h2 className="sr-only">Liste des événements</h2>
          {affiches.map((e) => {
            const etat = etatEvenement(e)
            const n = e.inscriptions_count ?? 0
            return (
              <LigneEvenement
                key={e.id}
                evenement={e}
                complement={
                  <span className="flex flex-wrap items-center gap-2">
                    {e.type && <Etiquette ton="bleu">{e.type}</Etiquette>}
                    <Etiquette ton={etat.ton} point>
                      {etat.label}
                    </Etiquette>
                    <span className="text-[13px] font-semibold text-texte">
                      {n} inscrit{n > 1 ? "s" : ""}
                    </span>
                  </span>
                }
                actions={
                  <>
                    <LienBouton href={`/dashboard/events/${e.id}#inscrits`} variante="discret" taille="sm" className="min-h-10 px-4">
                      Inscrits
                    </LienBouton>
                    <LienBouton href={`/dashboard/events/${e.id}`} variante={can("events:update") ? "vert" : "discret"} taille="sm" className="min-h-10 px-4">
                      {can("events:update") ? "Modifier" : "Voir"}
                    </LienBouton>
                    {can("events:delete") && (
                      <BoutonIcone icone={Trash2} danger label={`Supprimer « ${e.titre} »`} onClick={() => setASupprimer(e)} />
                    )}
                  </>
                }
              />
            )
          })}
        </Carte>
      )}

      <p className="flex items-start gap-3 rounded-[18px] bg-[#F7EEDC] px-5 py-4 text-sm leading-normal text-[#5E4012]">
        <Info className="mt-0.5 size-[18px] flex-none" strokeWidth={1.9} aria-hidden="true" />
        Un événement passé est archivé automatiquement : ses inscriptions se ferment, et ses supports restent téléchargeables sur le site.
      </p>

      <SuppressionEvenement
        evenement={aSupprimer}
        onFermer={() => setASupprimer(null)}
        onSupprime={(s) => setDonnees((l) => l.filter((x) => x.id !== s.id))}
      />
    </PageBureau>
  )
}
