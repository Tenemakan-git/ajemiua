import { useEffect, useState } from "react"

/** Heure courante, rafraîchie régulièrement. `null` pendant le rendu serveur. */
export function useMaintenant(intervalleMs = 30_000): Date | null {
  const [maintenant, setMaintenant] = useState<Date | null>(null)

  useEffect(() => {
    setMaintenant(new Date())
    const id = setInterval(() => setMaintenant(new Date()), intervalleMs)
    return () => clearInterval(id)
  }, [intervalleMs])

  return maintenant
}
