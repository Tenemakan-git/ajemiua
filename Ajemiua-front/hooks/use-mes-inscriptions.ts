"use client"

import { useMemo } from "react"
import { useChargement } from "@/hooks/use-chargement"
import { DataService } from "@/lib/api/data"
import { estPasse, parDate } from "@/lib/evenements"
import type { Evenement, InscriptionEvenement } from "@/types"

export interface MaParticipation {
  inscription: InscriptionEvenement
  evenement: Evenement
}

async function chargerParticipations(): Promise<MaParticipation[]> {
  const [inscriptions, evenements] = await Promise.all([
    DataService.getMyInscriptionsEvenement(),
    DataService.getEvenements(),
  ])
  const parId = new Map(evenements.map((e) => [e.id, e]))
  // Un événement absent de la liste (archivé, par exemple) est demandé à part
  const manquants = inscriptions.map((i) => i.evenement).filter((id) => !parId.has(id))
  const complements = await Promise.allSettled([...new Set(manquants)].map((id) => DataService.getEvenementById(id)))
  for (const r of complements) if (r.status === "fulfilled") parId.set(r.value.id, r.value)

  return inscriptions.flatMap((inscription) => {
    const evenement = parId.get(inscription.evenement)
    return evenement ? [{ inscription, evenement }] : []
  })
}

/** Les inscriptions du membre connecté, séparées en « à venir » (du plus proche) et « passées » (du plus récent) */
export function useMesInscriptions() {
  const etat = useChargement(chargerParticipations, [] as MaParticipation[])
  const { aVenir, passees } = useMemo(() => {
    const maintenant = Date.now()
    const tri = (a: MaParticipation, b: MaParticipation) => parDate(a.evenement, b.evenement)
    return {
      aVenir: etat.donnees.filter((p) => !estPasse(p.evenement, maintenant)).sort(tri),
      passees: etat.donnees.filter((p) => estPasse(p.evenement, maintenant)).sort((a, b) => tri(b, a)),
    }
  }, [etat.donnees])
  return { ...etat, aVenir, passees }
}
