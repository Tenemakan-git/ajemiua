"use client"

import { useState, type ComponentProps } from "react"
import { Eye, EyeOff } from "lucide-react"
import { cn } from "@/lib/utils"
import { CLASSE_SAISIE } from "../ui"

/** Champ de mot de passe avec un bouton pour l'afficher ou le masquer */
export function ChampMotDePasse({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false)
  return (
    <span className="relative block">
      <input
        type={visible ? "text" : "password"}
        spellCheck={false}
        autoCapitalize="none"
        className={cn(CLASSE_SAISIE, "pr-12", className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        aria-pressed={visible}
        title={visible ? "Masquer" : "Afficher"}
        className="absolute right-1 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-gris hover:text-vert focus-visible:outline-2 focus-visible:outline-bleu"
      >
        {visible ? (
          <EyeOff className="size-[18px]" strokeWidth={1.9} aria-hidden="true" />
        ) : (
          <Eye className="size-[18px]" strokeWidth={1.9} aria-hidden="true" />
        )}
      </button>
    </span>
  )
}
