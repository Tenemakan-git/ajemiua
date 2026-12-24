"use client"

import { useCallback, useEffect, useState } from "react"

/**
 * Onglet ouvert, gardé dans l'adresse (#securite) : rechargement et lien direct.
 * `cles` doit être une constante (référence stable).
 */
export function useOngletUrl<C extends string>(cles: readonly C[], defaut: C): [C, (cle: C) => void] {
  const [onglet, setOnglet] = useState<C>(defaut)

  useEffect(() => {
    const lire = () => {
      const cle = cles.find((c) => `#${c}` === window.location.hash)
      if (cle) setOnglet(cle)
    }
    lire()
    window.addEventListener("hashchange", lire)
    return () => window.removeEventListener("hashchange", lire)
  }, [cles])

  const ouvrir = useCallback((cle: C) => {
    setOnglet(cle)
    window.history.replaceState(window.history.state, "", `#${cle}`)
  }, [])

  return [onglet, ouvrir]
}
