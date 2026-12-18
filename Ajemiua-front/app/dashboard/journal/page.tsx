"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight, History, Lock } from "lucide-react"
import { PageBureau } from "@/components/back-office/coque-bureau"
import { Avatar, BoutonIcone, Carte, CLASSE_SAISIE, Etiquette, MessageErreur, Squelette, Vide, type Ton } from "@/components/back-office/ui"
import { useChargement } from "@/hooks/use-chargement"
import { usePermissions } from "@/hooks/use-permissions"
import { api } from "@/lib/api"
import { PAGE_JOURNAL_VIDE } from "@/lib/api/journal"
import { dateLongue, heure, jourISO } from "@/lib/dates"
import { cn } from "@/lib/utils"
import type { LigneJournal } from "@/types"

const MODULES: Record<string, string> = {
  news: "Actualités",
  events: "Événements",
  galerie: "Galerie",
  resources: "Bibliothèque",
  reminders: "Rappels",
  prayer_times: "Horaires de prière",
  prayer_spaces: "Espaces de prière",
  members: "Membres",
  roles: "Rôles",
  permissions: "Permissions",
  archives: "Archives",
  push: "Notifications",
  settings: "Paramètres",
}

const ACTIONS: Record<string, { label: string; ton: Ton }> = {
  creer: { label: "Création", ton: "ok" },
  modifier: { label: "Modification", ton: "bleu" },
  supprimer: { label: "Suppression", ton: "rouge" },
  valider: { label: "Demande validée", ton: "ok" },
  refuser: { label: "Demande refusée", ton: "rouge" },
  importer: { label: "Import de membres", ton: "ok" },
  reinitialiser: { label: "Mot de passe réinitialisé", ton: "or" },
  pointer: { label: "Présence", ton: "bleu" },
  tester: { label: "Notification de test", ton: "gris" },
  deconnecter: { label: "Déconnexion générale", ton: "or" },
}

/** Les lignes sont déjà triées de la plus récente à la plus ancienne */
function parJour(lignes: LigneJournal[]): [string, LigneJournal[]][] {
  const jours = new Map<string, LigneJournal[]>()
  for (const l of lignes) {
    const j = jourISO(l.created_at)
    jours.set(j, [...(jours.get(j) ?? []), l])
  }
  return [...jours]
}

export default function PageJournal() {
  const { can } = usePermissions()
  const peutLire = can("journal:read")
  const [module, setModule] = useState("")
  const [page, setPage] = useState(1)
  const { donnees, chargement, erreur, recharger } = useChargement(
    () => (peutLire ? api.journal.lister({ page, module }) : Promise.resolve(PAGE_JOURNAL_VIDE)),
    PAGE_JOURNAL_VIDE,
    [peutLire, page, module],
  )

  if (!peutLire) {
    return (
      <PageBureau surtitre="Réglages" titre="Journal d'activité">
        <Vide icone={Lock} titre="Accès refusé" texte="Ton rôle ne permet pas de consulter le journal." />
      </PageBureau>
    )
  }

  return (
    <PageBureau
      surtitre="Réglages"
      titre="Journal d'activité"
      sousTitre="Qui a fait quoi dans l'espace bureau : créations, modifications, suppressions."
      actions={
        <select
          aria-label="Filtrer par rubrique"
          className={cn(CLASSE_SAISIE, "min-h-11 w-auto rounded-full text-sm")}
          value={module}
          onChange={(e) => {
            setModule(e.target.value)
            setPage(1)
          }}
        >
          <option value="">Toutes les rubriques</option>
          {Object.entries(MODULES).map(([cle, label]) => (
            <option key={cle} value={cle}>
              {label}
            </option>
          ))}
        </select>
      }
    >
      {erreur ? (
        <MessageErreur onReessayer={recharger}>{erreur}</MessageErreur>
      ) : chargement ? (
        <Squelette lignes={6} />
      ) : donnees.resultats.length === 0 ? (
        <Vide icone={History} titre="Rien à afficher" texte="Les actions du bureau apparaîtront ici au fur et à mesure." />
      ) : (
        <>
          {parJour(donnees.resultats).map(([jour, lignes]) => (
            <section key={jour} className="flex flex-col gap-2.5">
              <h2 className="text-sm font-bold text-texte">{dateLongue(jour)}</h2>
              <Carte className="px-5 py-1 sm:px-6">
                <ul>
                  {lignes.map((l) => {
                    const action = ACTIONS[l.action] ?? { label: l.action, ton: "gris" as const }
                    return (
                      <li key={l.id} className="flex items-start gap-3.5 border-t border-[#EEF2EF] py-3.5 first:border-t-0">
                        <Avatar nom={l.acteur} taille={36} />
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <Etiquette ton={action.ton}>{action.label}</Etiquette>
                            <span className="min-w-0 break-words text-sm font-semibold text-encre">
                              {(l.module !== "settings" && l.libelle) || MODULES[l.module] || l.module}
                            </span>
                          </span>
                          <span className="text-[13px] text-gris">
                            {l.acteur} · {MODULES[l.module] ?? l.module}
                          </span>
                        </div>
                        <time dateTime={l.created_at} className="flex-none text-[13px] tabular-nums text-gris">
                          {heure(l.created_at)}
                        </time>
                      </li>
                    )
                  })}
                </ul>
              </Carte>
            </section>
          ))}
          {donnees.pages > 1 && (
            <nav aria-label="Pages du journal" className="flex items-center justify-between gap-3 text-sm text-gris">
              <span>
                Page {donnees.page} sur {donnees.pages} · {donnees.total} actions
              </span>
              <span className="flex gap-2">
                <BoutonIcone icone={ChevronLeft} label="Page précédente" disabled={page <= 1} onClick={() => setPage(page - 1)} />
                <BoutonIcone icone={ChevronRight} label="Page suivante" disabled={page >= donnees.pages} onClick={() => setPage(page + 1)} />
              </span>
            </nav>
          )}
        </>
      )}
    </PageBureau>
  )
}
