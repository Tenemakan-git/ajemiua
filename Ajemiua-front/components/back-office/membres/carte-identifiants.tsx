"use client"

import { useState } from "react"
import { Check, Copy, KeyRound } from "lucide-react"
import { cn } from "@/lib/utils"

/** Matricule + mot de passe de départ d'un compte créé, avec un bouton pour tout copier */
export function CarteIdentifiants({
  nom,
  matricule,
  motDePasse,
  reinitialisation,
  pourSoi,
  className,
}: {
  nom: string
  matricule: string
  motDePasse: string
  /** mot de passe remis par le bureau (et non compte créé) */
  reinitialisation?: boolean
  /** affichés au membre lui-même (adhésion sans validation) */
  pourSoi?: boolean
  className?: string
}) {
  const [copie, setCopie] = useState(false)
  const [echec, setEchec] = useState(false)

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(`Matricule : ${matricule}\nMot de passe : ${motDePasse}`)
      setEchec(false)
      setCopie(true)
      setTimeout(() => setCopie(false), 2500)
    } catch {
      setEchec(true)
    }
  }

  return (
    <div className={cn("flex flex-col gap-4 rounded-[18px] border border-[#BFE3CF] bg-[#EEF8F2] p-5", className)}>
      <div className="flex items-center gap-3">
        <span className="inline-flex size-10 flex-none items-center justify-center rounded-full bg-white text-vert">
          <KeyRound className="size-5" strokeWidth={1.9} aria-hidden="true" />
        </span>
        <p className="text-sm text-texte">
          {reinitialisation ? "Nouveaux identifiants de " : "Compte de "}
          <b className="text-encre">{nom}</b>
          {reinitialisation ? " :" : pourSoi ? " créé :" : " créé. Transmettez-lui ces identifiants :"}
        </p>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        {[
          ["Matricule", matricule],
          ["Mot de passe de départ", motDePasse],
        ].map(([terme, valeur]) => (
          <div key={terme} className="flex flex-col gap-1 rounded-xl border border-trait bg-white px-4 py-3">
            <dt className="text-xs font-bold uppercase tracking-[.06em] text-gris">{terme}</dt>
            <dd className="select-all font-mono text-lg font-semibold text-encre">{valeur}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={copier}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-bordure bg-white px-4 text-sm font-bold text-vert hover:border-vert"
        >
          {copie ? (
            <Check className="size-4" strokeWidth={2.4} aria-hidden="true" />
          ) : (
            <Copy className="size-4" strokeWidth={1.9} aria-hidden="true" />
          )}
          {copie ? "Copié" : "Copier les identifiants"}
        </button>
        <span role="status" className="text-[13px] text-gris">
          {echec ? "Copie impossible : sélectionnez le texte à la main." : "Le mot de passe devra être changé à la première connexion."}
        </span>
      </div>
    </div>
  )
}
