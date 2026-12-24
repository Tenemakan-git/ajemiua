"use client"

import { useId, type ReactNode } from "react"
import { cn } from "@/lib/utils"

export interface Option<V extends string> {
  valeur: V
  label: ReactNode
}

/** Choix exclusif (partagé par tous les formulaires du back-office) en pastilles (boutons radio natifs : flèches du clavier, nom accessible) */
export function ChoixSegmente<V extends string>({
  options,
  valeur,
  onChange,
  legende,
  aide,
  className,
}: {
  options: Option<V>[]
  valeur: V
  onChange: (v: V) => void
  legende: ReactNode
  aide?: ReactNode
  className?: string
}) {
  const nom = useId()
  return (
    <fieldset className={cn("flex min-w-0 flex-col gap-2", className)}>
      <legend className="mb-2 text-sm font-semibold text-encre">{legende}</legend>
      <div className="flex w-full max-w-full flex-wrap gap-1.5 rounded-2xl border border-trait bg-white p-[5px] sm:w-fit sm:rounded-full">
        {options.map((o) => {
          const on = o.valeur === valeur
          return (
            <label
              key={o.valeur}
              className={cn(
                "inline-flex min-h-10 flex-none cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-bleu",
                on ? "bg-vert text-white" : "text-gris hover:text-vert",
              )}
            >
              <input
                type="radio"
                name={nom}
                value={o.valeur}
                checked={on}
                onChange={() => onChange(o.valeur)}
                className="sr-only"
              />
              {o.label}
            </label>
          )
        })}
      </div>
      {aide && <span className="text-[13px] font-medium text-gris">{aide}</span>}
    </fieldset>
  )
}
