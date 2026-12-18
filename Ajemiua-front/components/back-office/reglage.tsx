"use client"

import { Champ, CLASSE_SAISIE, Interrupteur } from "./ui"
import { cn } from "@/lib/utils"

/** Ligne libellé + aide + interrupteur (formulaires et paramètres) */
export function Reglage({
  label,
  aide,
  actif,
  onChange,
  disabled,
  className,
}: {
  label: string
  aide?: string
  actif: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
  className?: string
}) {
  return (
    <div className={cn("flex items-start justify-between gap-3", className)}>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-semibold text-encre">{label}</span>
        {aide && <span className="text-[13px] text-gris">{aide}</span>}
      </span>
      <Interrupteur actif={actif} onChange={onChange} label={label} disabled={disabled} />
    </div>
  )
}

/** « Programmer la mise en ligne » : interrupteur, puis date et heure (actualités et événements) */
export function ReglageProgrammation({
  actif,
  date,
  onActif,
  onDate,
  erreur,
  disabled,
}: {
  actif: boolean
  /** AAAA-MM-JJTHH:mm, heure d'Abidjan */
  date: string
  onActif: (v: boolean) => void
  onDate: (v: string) => void
  erreur?: string
  disabled?: boolean
}) {
  return (
    <div className="flex flex-col gap-2">
      <Reglage
        label="Programmer la mise en ligne"
        aide="Le contenu apparaît sur le site, et la notification part, à l'heure choisie."
        actif={actif}
        onChange={onActif}
        disabled={disabled}
      />
      {actif && (
        <Champ label="Mise en ligne le" requis erreur={erreur} aide="Heure d'Abidjan">
          {(id) => (
            <input
              id={id}
              type="datetime-local"
              className={cn(CLASSE_SAISIE, "max-w-[260px]")}
              value={date}
              onChange={(e) => onDate(e.target.value)}
              disabled={disabled}
              aria-invalid={!!erreur}
            />
          )}
        </Champ>
      )}
    </div>
  )
}

/** Erreur de saisie d'une mise en ligne programmée (Abidjan = UTC) */
export function erreurProgrammation(actif: boolean, date: string): string | undefined {
  if (!actif) return undefined
  if (!date) return "Choisis la date et l'heure."
  return new Date(`${date}:00Z`).getTime() <= Date.now() ? "Choisis une date à venir." : undefined
}
