"use client"

import { Check } from "lucide-react"
import { Avatar, Etiquette } from "@/components/back-office/ui"
import type { Role, User } from "@/types"
import { libelleRole, nomComplet, rolesDe, tonRole } from "./outils"

/** Avatar, nom, puis matricule · filière en dessous */
export function CelluleMembre({ membre }: { membre: User }) {
  const nom = nomComplet(membre) || membre.matricule
  return (
    <span className="flex min-w-0 items-center gap-3">
      <Avatar nom={nom} photo={membre.photo} taille={38} />
      <span className="flex min-w-0 flex-col gap-0.5">
        <b className="truncate text-sm text-encre">{nom}</b>
        <span className="truncate text-[13px] text-gris">
          <span className="font-semibold tabular-nums text-texte">{membre.matricule}</span>
          {membre.filiere ? ` · ${membre.filiere}` : ""}
        </span>
      </span>
    </span>
  )
}

export function RolesMembre({ membre, roles }: { membre: User; roles?: Role[] }) {
  const liste = rolesDe(membre, roles)
  if (!liste.length) return <span className="text-[13px] text-gris">Aucun rôle</span>
  return (
    <span className="flex flex-wrap gap-1.5">
      {liste.map((r) => (
        <Etiquette key={r.id} ton={tonRole(r.type)}>
          {libelleRole(r.type)}
        </Etiquette>
      ))}
    </span>
  )
}

export function StatutCompte({ actif }: { actif: boolean }) {
  return (
    <Etiquette ton={actif ? "ok" : "gris"} point>
      {actif ? "Actif" : "Désactivé"}
    </Etiquette>
  )
}

export function StatutMotDePasse({ change }: { change?: boolean }) {
  return change ? (
    <Etiquette ton="ok">
      <Check className="size-3" strokeWidth={3} aria-hidden="true" />
      Changé
    </Etiquette>
  ) : (
    <Etiquette ton="or">À changer</Etiquette>
  )
}
