import { useEffect, useState } from "react"
import { EXEMPLES_ACTIFS } from "@/lib/exemples"

interface Donnees<T> {
  donnees: T[]
  chargement: boolean
  erreur: boolean
  /** Vrai quand les textes d'exemple remplacent des données absentes (développement uniquement) */
  exemple: boolean
}

/** Charge une liste depuis l'API. `charger` et `exemples` doivent être des références stables. */
export function useDonnees<T>(charger: () => Promise<T[]>, exemples: T[]): Donnees<T> {
  const [etat, setEtat] = useState<Donnees<T>>({ donnees: [], chargement: true, erreur: false, exemple: false })

  useEffect(() => {
    let annule = false
    const terminer = (donnees: T[], erreur: boolean) => {
      if (annule) return
      const exemple = donnees.length === 0 && EXEMPLES_ACTIFS && exemples.length > 0
      setEtat({ donnees: exemple ? exemples : donnees, chargement: false, erreur: erreur && !exemple, exemple })
    }
    charger().then(
      (d) => terminer(d, false),
      () => terminer([], true),
    )
    return () => {
      annule = true
    }
  }, [charger, exemples])

  return etat
}
