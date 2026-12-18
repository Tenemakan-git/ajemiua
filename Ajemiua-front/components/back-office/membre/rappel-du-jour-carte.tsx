"use client"

import { useEffect, useState } from "react"
import { depuisApi, RAPPELS_DE_BASE, type Rappel } from "@/components/accueil/rappel-du-jour"
import { useMaintenant } from "@/hooks/use-maintenant"
import { DataService } from "@/lib/api/data"
import { cn } from "@/lib/utils"

/** Le rappel du jour (le même que sur l'accueil du site), en carte compacte */
export function RappelDuJourCarte({ className }: { className?: string }) {
  const maintenant = useMaintenant()
  const [rappels, setRappels] = useState<Rappel[]>(RAPPELS_DE_BASE)

  useEffect(() => {
    let annule = false
    DataService.getPublicRappelsIslamiques().then(
      (liste) => {
        const publies = liste.filter((r) => r.contenu_arabe || r.traduction).map(depuisApi)
        if (!annule && publies.length) setRappels(publies)
      },
      () => undefined, // API absente : on garde les rappels de base
    )
    return () => {
      annule = true
    }
  }, [])

  if (!maintenant) return null
  const jour = Math.floor(maintenant.getTime() / 86_400_000)
  const rappel = rappels[jour % rappels.length]

  return (
    <section
      aria-label="Rappel du jour"
      className={cn("rounded-[22px] border border-[#EFE4CC] bg-[#FBF8F0] p-[18px] sm:p-6", className)}
    >
      <h2 className="text-[11px] font-bold uppercase tracking-[.12em] text-[#7A5418] sm:text-xs">Rappel du jour</h2>
      {rappel.arabe && (
        <p dir="rtl" lang="ar" className="mt-3 font-arabic text-[22px] leading-[1.7] text-encre sm:text-[26px]">
          {rappel.arabe}
        </p>
      )}
      {rappel.traduction && (
        <p className="mt-2 font-serif text-base italic leading-normal text-encre sm:text-lg">« {rappel.traduction} »</p>
      )}
      {rappel.reference && <p className="mt-2.5 text-[13px] text-gris">{rappel.reference}</p>}
    </section>
  )
}
