"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

/** Les statistiques sont sur le tableau de bord */
export default function RedirectionStatistiques() {
  const router = useRouter()
  useEffect(() => router.replace("/dashboard"), [router])
  return null
}
