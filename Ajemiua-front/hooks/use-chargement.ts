"use client"

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react"

export interface Chargement<T> {
  donnees: T
  chargement: boolean
  erreur: string | null
  recharger: () => Promise<void>
  setDonnees: Dispatch<SetStateAction<T>>
}

/**
 * Charge une donnée de l'API au montage (et quand `deps` change), avec état de chargement et d'erreur.
 * `initial` est la valeur affichée avant la réponse, et gardée en cas d'erreur.
 */
export function useChargement<T>(charger: () => Promise<T>, initial: T, deps: unknown[] = []): Chargement<T> {
  const [donnees, setDonnees] = useState<T>(initial)
  const [chargement, setChargement] = useState(true)
  const [erreur, setErreur] = useState<string | null>(null)
  const appel = useRef(0)

  const recharger = useCallback(async () => {
    const numero = ++appel.current
    setChargement(true)
    setErreur(null)
    try {
      const resultat = await charger()
      if (numero === appel.current) setDonnees(resultat)
    } catch (e) {
      if (numero === appel.current) setErreur(e instanceof Error ? e.message : "Erreur de chargement")
    } finally {
      if (numero === appel.current) setChargement(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    recharger()
  }, [recharger])

  return { donnees, chargement, erreur, recharger, setDonnees }
}
