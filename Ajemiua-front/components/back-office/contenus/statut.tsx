import type { ReactNode } from "react"
import { Etiquette, type Ton } from "@/components/back-office/ui"

/** États de publication communs aux contenus du bureau (actualités, ressources, galerie…) */
const STATUTS = {
  publie: { label: "Publiée", ton: "ok" },
  enLigne: { label: "En ligne", ton: "ok" },
  programme: { label: "Programmée", ton: "or" },
  brouillon: { label: "Brouillon", ton: "gris" },
  archive: { label: "Archivée", ton: "gris" },
  masque: { label: "Masquée", ton: "gris" },
} as const satisfies Record<string, { label: string; ton: Ton }>

export type StatutPublication = keyof typeof STATUTS

/** Pastille d'état de publication ; `children` remplace le libellé par défaut */
export function EtiquetteStatut({
  statut,
  point,
  className,
  children,
}: {
  statut: StatutPublication
  point?: boolean
  className?: string
  children?: ReactNode
}) {
  const { label, ton } = STATUTS[statut]
  return (
    <Etiquette ton={ton} point={point} className={className}>
      {children ?? label}
    </Etiquette>
  )
}
