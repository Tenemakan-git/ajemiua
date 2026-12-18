"use client"

import { useMemo, useState } from "react"
import { Plus, X } from "lucide-react"
import { Avatar, Bouton, Recherche } from "@/components/back-office/ui"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { User, UserRole } from "@/types"

/** Nombre de personnes affichées avant « et N autres » (le rôle étudiant peut en compter des milliers) */
const MAX_AFFICHES = 24

const nomComplet = (u: User) => `${u.prenom} ${u.nom}`.trim() || u.matricule

/** Titulaires d'un rôle : pastilles, retrait et ajout d'une personne */
export function TitulairesRole({
  nomDuRole,
  liens,
  utilisateurs,
  moi,
  modifiable,
  onAjouter,
  onRetirer,
}: {
  nomDuRole: string
  /** attributions de ce rôle (/api/userroles/) */
  liens: UserRole[]
  /** null sans la permission members:read : on n'affiche alors que le nombre */
  utilisateurs: User[] | null
  moi?: number
  modifiable: boolean
  onAjouter: (user: User) => Promise<void>
  onRetirer: (lien: UserRole, user?: User) => Promise<void>
}) {
  const [ajout, setAjout] = useState(false)
  const [recherche, setRecherche] = useState("")
  const [occupe, setOccupe] = useState<number | null>(null)

  const parId = useMemo(() => new Map((utilisateurs ?? []).map((u) => [u.id, u])), [utilisateurs])
  const titulaires = new Set(liens.map((l) => l.user))
  const total = liens.length

  // L'API refuse de modifier ses propres rôles et ceux du compte système ADMIN001
  const retirable = (u?: User) => modifiable && !!u && u.id !== moi && u.matricule !== "ADMIN001"

  const candidats = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    if (!q || !utilisateurs) return []
    return utilisateurs
      .filter((u) => !titulaires.has(u.id) && u.id !== moi)
      .filter((u) => `${u.prenom} ${u.nom} ${u.matricule}`.toLowerCase().includes(q))
      .slice(0, 8)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recherche, utilisateurs, liens, moi])

  async function executer(cle: number, action: () => Promise<void>) {
    setOccupe(cle)
    try {
      await action()
    } finally {
      setOccupe(null)
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-[13px] font-semibold text-encre">
        {total === 0
          ? "Personne n'a encore ce rôle"
          : `${total.toLocaleString("fr-FR")} personne${total > 1 ? "s ont" : " a"} ce rôle`}
      </p>
      {utilisateurs === null ? (
        total > 0 && <p className="text-[13px] text-gris">Les noms s'affichent avec la permission de voir les membres.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {liens.slice(0, MAX_AFFICHES).map((l) => {
            const u = parId.get(l.user)
            const nom = u ? nomComplet(u) : `Compte n° ${l.user}`
            return (
              <li key={l.id} className="flex min-h-[46px] items-center gap-2.5 rounded-full border border-trait py-1.5 pl-1.5 pr-3">
                <Avatar nom={nom} taille={30} />
                <span className="text-[13px] font-semibold text-encre">{nom}</span>
                {retirable(u) && (
                  <button
                    type="button"
                    aria-label={`Retirer le rôle ${nomDuRole} à ${nom}`}
                    title="Retirer le rôle"
                    disabled={occupe === l.id}
                    onClick={() => executer(l.id, () => onRetirer(l, u))}
                    className="-mr-1.5 inline-flex size-8 items-center justify-center rounded-full text-discret hover:bg-[#FBE7E4] hover:text-[#9A2D1F] disabled:opacity-50"
                  >
                    <X className="size-4" strokeWidth={2} aria-hidden="true" />
                  </button>
                )}
              </li>
            )
          })}
          {total > MAX_AFFICHES && (
            <li className="flex min-h-[46px] items-center px-2 text-[13px] text-gris">
              et {(total - MAX_AFFICHES).toLocaleString("fr-FR")} autres
            </li>
          )}
          {modifiable && (
            <li>
              <button
                type="button"
                onClick={() => {
                  setRecherche("")
                  setAjout(true)
                }}
                className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full border-[1.5px] border-dashed border-[#BFD0C6] px-3.5 text-[13px] font-semibold text-vert hover:border-vert"
              >
                <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                Ajouter une personne
              </button>
            </li>
          )}
        </ul>
      )}

      <Dialog open={ajout} onOpenChange={setAjout}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl font-medium text-encre">Ajouter une personne</DialogTitle>
            <DialogDescription>Elle recevra les permissions du rôle « {nomDuRole} ».</DialogDescription>
          </DialogHeader>
          <Recherche
            valeur={recherche}
            onChange={setRecherche}
            label="Rechercher un membre"
            placeholder="Nom, prénom ou matricule"
          />
          <div aria-live="polite" className="flex max-h-[320px] flex-col overflow-y-auto">
            {!recherche.trim() ? (
              <p className="py-3 text-sm text-gris">Tapez un nom ou un matricule.</p>
            ) : candidats.length === 0 ? (
              <p className="py-3 text-sm text-gris">Aucun membre trouvé sans ce rôle.</p>
            ) : (
              candidats.map((u) => (
                <div key={u.id} className="flex items-center gap-3 border-t border-[#EEF2EF] py-2.5 first:border-t-0">
                  <Avatar nom={nomComplet(u)} taille={34} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <b className="truncate text-sm text-encre">{nomComplet(u)}</b>
                    <span className="text-xs text-gris">{u.matricule}</span>
                  </span>
                  <Bouton
                    taille="sm"
                    className="min-h-10 px-4"
                    disabled={occupe === -u.id}
                    aria-label={`Ajouter ${nomComplet(u)}`}
                    onClick={() => executer(-u.id, () => onAjouter(u))}
                  >
                    Ajouter
                  </Bouton>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
