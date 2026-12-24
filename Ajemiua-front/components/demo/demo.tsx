"use client"

/** Repères du mode démo (NEXT_PUBLIC_DEMO=1) : rien n'est affiché sans la variable. */
import { useState } from "react"
import { FlaskConical, RotateCcw } from "lucide-react"
import { MODE_DEMO } from "@/lib/api/client"
import { COMPTES_DEMO, MOT_DE_PASSE_DEMO } from "@/lib/api/demo/comptes"

async function reinitialiser() {
  const { reinitialiserDemo } = await import("@/lib/api/demo/serveur")
  reinitialiserDemo()
  for (const s of [localStorage, sessionStorage]) {
    s.removeItem("access_token")
    s.removeItem("refresh_token")
    s.removeItem("user")
  }
  window.location.href = "/authentification/login"
}

/** Pastille discrète, en bas à gauche de toutes les pages */
export function PastilleDemo() {
  if (!MODE_DEMO) return null
  return (
    <div className="pointer-events-none fixed bottom-3 right-3 z-[60] print:hidden">
      <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[#E7D9B8] bg-[#FBF4E4]/95 px-3 py-1.5 text-[12px] font-semibold text-[#7A5A14] shadow-sm">
        <FlaskConical className="size-3.5" aria-hidden="true" />
        Mode démo : données fictives
      </span>
    </div>
  )
}

/** Bandeau de la page de connexion : comptes de démo, à remplir d'un clic */
export function ComptesDemo({ onChoisir }: { onChoisir: (matricule: string, motDePasse: string) => void }) {
  const [confirmer, setConfirmer] = useState(false)
  if (!MODE_DEMO) return null
  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border border-[#E7D9B8] bg-[#FBF4E4] p-4 text-[13px] leading-snug text-[#5E4612]">
      <p className="flex items-center gap-1.5 font-semibold">
        <FlaskConical className="size-4" aria-hidden="true" />
        Mode démo : données fictives
      </p>
      <p>Aucune donnée n&apos;est envoyée : tes changements restent dans ce navigateur. Mot de passe des deux comptes : <b>{MOT_DE_PASSE_DEMO}</b></p>
      <div className="flex flex-wrap gap-2">
        {Object.values(COMPTES_DEMO).map((c) => (
          <button
            key={c.matricule}
            type="button"
            onClick={() => onChoisir(c.matricule, MOT_DE_PASSE_DEMO)}
            className="flex min-h-10 flex-col items-start rounded-xl border border-[#E7D9B8] bg-white px-3 py-1.5 text-left hover:border-[#C9A75A]"
          >
            <span className="font-semibold">{c.libelle}</span>
            <span className="font-mono text-[12px]">{c.matricule}</span>
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => (confirmer ? reinitialiser() : setConfirmer(true))}
        className="inline-flex w-fit items-center gap-1.5 text-[12px] font-semibold underline-offset-2 hover:underline"
      >
        <RotateCcw className="size-3.5" aria-hidden="true" />
        {confirmer ? "Confirmer : tout remettre comme au départ" : "Réinitialiser la démo"}
      </button>
    </div>
  )
}
