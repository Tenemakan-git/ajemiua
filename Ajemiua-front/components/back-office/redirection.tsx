"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

/** Ancienne adresse du bureau : renvoie vers la nouvelle sans garder l'ancienne dans l'historique */
export function Redirection({ vers }: { vers: string }) {
  const router = useRouter()
  useEffect(() => {
    router.replace(vers)
  }, [router, vers])
  return (
    <p role="status" className="px-5 py-10 text-sm text-gris sm:px-10">
      Redirection…
    </p>
  )
}
