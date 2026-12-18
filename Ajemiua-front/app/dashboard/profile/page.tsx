"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

/** Le profil se gère désormais dans Mon espace */
export default function RedirectionProfil() {
  const router = useRouter()
  useEffect(() => router.replace("/profil"), [router])
  return null
}
