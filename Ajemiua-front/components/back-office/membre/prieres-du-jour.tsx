"use client"

import Link from "next/link"
import { Clock } from "lucide-react"
import { useHoraires } from "@/hooks/use-horaires"
import { useMaintenant } from "@/hooks/use-maintenant"
import { dureeLisible, PRIERES, prochainePriere } from "@/lib/prayer/horaires"
import { cn } from "@/lib/utils"
import { Carte } from "../ui"

function usePrieres() {
  const horaires = useHoraires()
  const maintenant = useMaintenant()
  const prochaine = maintenant ? prochainePriere(horaires, maintenant) : null
  return { horaires, prochaine }
}

/** Les cinq prières du jour, la prochaine mise en avant (colonne de droite sur ordinateur) */
export function PrieresDuJour({ className }: { className?: string }) {
  const { horaires, prochaine } = usePrieres()
  return (
    <Carte className={cn("p-[22px]", className)}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-[22px] font-medium text-encre">Prières du jour</h2>
        <span className="text-xs text-gris">{horaires.ville}</span>
      </div>
      <ol className="flex flex-col gap-0.5">
        {PRIERES.map(({ cle, nom, arabe }, i) => {
          const active = prochaine?.index === i
          const passee = prochaine && !prochaine.demain && i < prochaine.index
          return (
            <li
              key={cle}
              aria-current={active ? "time" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5",
                active ? "bg-vert py-3 text-white" : "py-2.5",
                passee && "text-[#7B8A82]",
              )}
            >
              <span className={active ? "font-bold" : "font-semibold"}>{nom}</span>
              <span lang="ar" className={cn("font-arabic text-[17px]", active ? "text-menthe" : "text-[#7B8A82]")}>
                {arabe}
              </span>
              {active && prochaine && (
                <span className="ml-auto text-xs text-menthe">dans {dureeLisible(prochaine.minutes)}</span>
              )}
              <span className={cn("tabular-nums", active ? "text-base font-bold" : "ml-auto font-semibold")}>
                {horaires[cle]}
              </span>
            </li>
          )
        })}
      </ol>
      <Link href="/prayer-spaces" className="mt-3.5 block text-[13px] font-bold text-surtitre hover:text-vert">
        Trouver un espace de prière sur le campus
      </Link>
    </Carte>
  )
}

/** Bandeau vert « prochaine prière » (téléphone) */
export function ProchainePriere({ className }: { className?: string }) {
  const { horaires, prochaine } = usePrieres()
  if (!prochaine) return null
  const priere = PRIERES[prochaine.index]
  return (
    <Link
      href="/prayer-spaces"
      className={cn("flex items-center gap-3.5 rounded-[22px] bg-vert p-[18px] text-white", className)}
    >
      <span className="inline-flex size-[46px] flex-none items-center justify-center rounded-full bg-white/[.12]">
        <Clock className="size-[22px]" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-xs text-menthe">Prochaine prière · dans {dureeLisible(prochaine.minutes)}</span>
        <span className="mt-0.5 text-xl font-bold">
          {priere.nom}{" "}
          <span lang="ar" className="font-arabic font-normal text-menthe">
            {priere.arabe}
          </span>
        </span>
      </span>
      <span className="ml-auto font-serif text-[30px] tabular-nums">{horaires[priere.cle]}</span>
    </Link>
  )
}
