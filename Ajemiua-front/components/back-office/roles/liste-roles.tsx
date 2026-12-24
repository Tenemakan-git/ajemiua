"use client"

import { Plus, Shield, ShieldCheck, User } from "lucide-react"
import { estAdmin } from "@/components/back-office/roles/modules"
import { Carte } from "@/components/back-office/ui"
import { majuscule } from "@/lib/dates"
import { cn } from "@/lib/utils"
import type { Role } from "@/types"

/** Rôle attribué par défaut aux comptes étudiants */
const estRoleDeBase = (type: string) => ["étudiant", "etudiant", "membre"].includes(type.toLowerCase())

export const nomRole = (type: string) => majuscule(type)

/** Liste des rôles avec le nombre de titulaires ; le rôle choisi est encadré */
export function ListeRoles({
  roles,
  nombres,
  choisi,
  onChoisir,
  onNouveau,
}: {
  roles: Role[]
  nombres: Map<number, number>
  choisi: number | null
  onChoisir: (id: number) => void
  /** absent sans la permission roles:create */
  onNouveau?: () => void
}) {
  return (
    <Carte className="p-3.5">
      <div className="flex items-center justify-between gap-3 px-2 pb-2.5 pt-1.5">
        <h2 className="text-[15px] font-bold text-encre">Rôles</h2>
        {onNouveau && (
          <button
            type="button"
            onClick={onNouveau}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-2 text-[13px] font-bold text-vert hover:text-surtitre"
          >
            <Plus className="size-4" strokeWidth={2.2} aria-hidden="true" />
            Nouveau rôle
          </button>
        )}
      </div>
      <ul className="flex flex-col gap-0.5">
        {roles.map((r) => {
          const actif = r.id === choisi
          const Icone = estAdmin(r.type) ? ShieldCheck : estRoleDeBase(r.type) ? User : Shield
          const nombre = nombres.get(r.id) ?? 0
          return (
            <li key={r.id}>
              <button
                type="button"
                aria-current={actif ? "true" : undefined}
                onClick={() => onChoisir(r.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-encre transition-colors",
                  actif ? "bg-[#F2F9FD] shadow-[inset_0_0_0_2px_var(--color-bleu-fonce)]" : "hover:bg-brume",
                )}
              >
                <span
                  className={cn(
                    "inline-flex size-[34px] flex-none items-center justify-center rounded-[10px]",
                    estRoleDeBase(r.type) ? "bg-[#EEF2EF] text-gris" : "bg-[#E5F3EA] text-[#17663F]",
                  )}
                >
                  <Icone className="size-[18px]" strokeWidth={1.9} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{nomRole(r.type)}</span>
                <span className="text-xs text-gris">
                  {nombre.toLocaleString("fr-FR")}
                  <span className="sr-only"> titulaire{nombre > 1 ? "s" : ""}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </Carte>
  )
}
