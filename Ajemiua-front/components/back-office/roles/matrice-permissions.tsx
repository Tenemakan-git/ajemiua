"use client"

import { useMemo } from "react"
import { ACTIONS, regrouper, type LigneModule } from "@/components/back-office/roles/modules"
import { Bouton, Coche, Tableau, type Colonne } from "@/components/back-office/ui"
import type { Permission } from "@/types"

/**
 * Matrice « ce que ce rôle peut faire » : une ligne par module, une colonne par action,
 * puis les droits hors CRUD. Les cases cochées sont `coches` ; rien n'est envoyé avant « Enregistrer ».
 */
export function MatricePermissions({
  permissions,
  coches,
  onBasculer,
  verrouillee,
  changements,
  envoi,
  onAnnuler,
  onEnregistrer,
}: {
  permissions: Permission[]
  coches: Set<number>
  onBasculer: (permission: number) => void
  /** lecture seule (rôle admin ou pas de permission roles:update) */
  verrouillee: boolean
  changements: number
  envoi: boolean
  onAnnuler: () => void
  onEnregistrer: () => void
}) {
  const { modules, autres } = useMemo(() => regrouper(permissions), [permissions])

  const colonnes: Colonne<LigneModule>[] = [
    {
      cle: "module",
      titre: "Ce que ce rôle peut faire",
      className: "w-[40%]",
      rendu: (m) => {
        const Icone = m.icone
        return (
          <span className="flex items-center gap-2.5 font-semibold text-encre">
            <Icone className="size-[18px] flex-none text-gris" strokeWidth={1.8} aria-hidden="true" />
            {m.label}
          </span>
        )
      },
    },
    ...ACTIONS.map((a) => ({
      cle: a.cle,
      titre: a.label,
      className: "text-center",
      rendu: (m: LigneModule) => {
        const p = m.actions[a.cle]
        if (!p) return <span className="text-discret" aria-label="Sans objet">—</span>
        return (
          <span className="inline-flex justify-center">
            <Coche
              coche={coches.has(p.id)}
              onChange={() => onBasculer(p.id)}
              label={`${m.label} : ${a.label.toLowerCase()}`}
              disabled={verrouillee || envoi}
            />
          </span>
        )
      },
    })),
  ]

  return (
    <div className="flex flex-col">
      <Tableau
        colonnes={colonnes}
        lignes={modules}
        cle={(m) => m.cle}
        largeurMin={620}
        className="rounded-none border-x-0 border-b-0"
      />

      {autres.length > 0 && (
        <div className="flex flex-col gap-1 border-t border-trait px-5 py-4 sm:px-[26px]">
          <h3 className="pb-1 text-xs font-bold uppercase tracking-[.06em] text-gris">Autres droits</h3>
          {autres.map((p) => (
            <label key={p.id} className="flex min-h-11 items-center gap-3 text-sm text-encre">
              <Coche
                coche={coches.has(p.id)}
                onChange={() => onBasculer(p.id)}
                label={p.label}
                disabled={verrouillee || envoi}
              />
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold">{p.label}</span>
                {p.description && <span className="text-[13px] text-gris">{p.description}</span>}
              </span>
            </label>
          ))}
        </div>
      )}

      {!verrouillee && (
        <div className="flex flex-wrap items-center gap-3 border-t border-trait bg-[#FAFBFA] px-5 py-4 sm:px-[26px]">
          <span className="text-[13px] text-gris" aria-live="polite">
            {changements === 0
              ? "Aucun changement"
              : `${changements} changement${changements > 1 ? "s" : ""} non enregistré${changements > 1 ? "s" : ""}`}
          </span>
          <span className="ml-auto flex flex-wrap gap-2.5">
            <Bouton variante="discret" taille="sm" disabled={changements === 0 || envoi} onClick={onAnnuler}>
              Annuler
            </Bouton>
            <Bouton taille="sm" disabled={changements === 0 || envoi} onClick={onEnregistrer}>
              {envoi ? "Enregistrement…" : "Enregistrer"}
            </Bouton>
          </span>
        </div>
      )}
    </div>
  )
}
