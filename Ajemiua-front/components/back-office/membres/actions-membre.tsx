"use client"

import { KeyRound, MoreHorizontal, Pencil, Power, Trash2 } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { User } from "@/types"
import { nomComplet } from "./outils"

/** Menu « … » d'une ligne de membre ; n'affiche que les actions permises */
export function ActionsMembre({
  membre,
  onModifier,
  onBasculer,
  onReinitialiser,
  onSupprimer,
}: {
  membre: User
  onModifier?: () => void
  /** activer / désactiver le compte */
  onBasculer?: () => void
  /** remettre le mot de passe provisoire */
  onReinitialiser?: () => void
  onSupprimer?: () => void
}) {
  if (!onModifier && !onBasculer && !onReinitialiser && !onSupprimer) return null
  const item = "min-h-10 cursor-pointer gap-2.5 rounded-lg px-3 text-sm font-semibold text-encre"
  return (
    // modal={false} : évite que le menu laisse la page bloquée quand il ouvre un panneau ou une confirmation
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label={`Actions pour ${nomComplet(membre) || membre.matricule}`}
        className="inline-flex size-10 items-center justify-center rounded-full border border-bordure bg-white text-vert hover:border-vert focus-visible:outline-2 focus-visible:outline-bleu"
      >
        <MoreHorizontal className="size-[18px]" strokeWidth={1.9} aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[210px] rounded-xl border-trait p-1.5">
        {onModifier && (
          <DropdownMenuItem className={item} onSelect={onModifier}>
            <Pencil className="text-vert" strokeWidth={1.9} aria-hidden="true" />
            Modifier
          </DropdownMenuItem>
        )}
        {onBasculer && (
          <DropdownMenuItem className={item} onSelect={onBasculer}>
            <Power className="text-vert" strokeWidth={1.9} aria-hidden="true" />
            {membre.is_member ? "Désactiver le compte" : "Réactiver le compte"}
          </DropdownMenuItem>
        )}
        {onReinitialiser && (
          <DropdownMenuItem className={item} onSelect={onReinitialiser}>
            <KeyRound className="text-vert" strokeWidth={1.9} aria-hidden="true" />
            Réinitialiser le mot de passe
          </DropdownMenuItem>
        )}
        {onSupprimer && (
          <>
            {(onModifier || onBasculer || onReinitialiser) && <DropdownMenuSeparator />}
            <DropdownMenuItem className={`${item} text-[#9A2D1F] focus:bg-[#FBE7E4] focus:text-[#9A2D1F]`} onSelect={onSupprimer}>
              <Trash2 className="text-[#9A2D1F]" strokeWidth={1.9} aria-hidden="true" />
              Supprimer
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
