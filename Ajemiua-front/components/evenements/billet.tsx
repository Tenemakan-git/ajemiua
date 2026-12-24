"use client"

import { useMemo } from "react"
import qrcode from "qrcode-generator"
import { CalendarDays, MapPin } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { formater, majuscule } from "@/lib/dates"
import { debutEvenement, horaireEvenement } from "@/lib/evenements"
import { cn } from "@/lib/utils"
import type { Evenement, InscriptionEvenement } from "@/types"

/** QR code dessiné en SVG (net à toutes les tailles, sans appel réseau) */
export function CodeQr({ valeur, label, className }: { valeur: string; label?: string; className?: string }) {
  const { taille, chemin } = useMemo(() => {
    const qr = qrcode(0, "M")
    qr.addData(valeur)
    qr.make()
    const n = qr.getModuleCount()
    let d = ""
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`
    return { taille: n + 8, chemin: d }
  }, [valeur])
  return (
    <svg
      viewBox={`0 0 ${taille} ${taille}`}
      role="img"
      aria-label={label ?? `QR code du billet ${valeur}`}
      shapeRendering="crispEdges"
      className={cn("bg-white", className)}
    >
      <path d={chemin} fill="#000" />
    </svg>
  )
}

/** « K7M2Q X4PRT » : plus facile à lire et à dicter */
export const codeLisible = (code: string) => `${code.slice(0, 5)} ${code.slice(5)}`

/** Billet d'une inscription, à présenter à l'entrée */
export function Billet({
  evenement,
  inscription,
  nom,
  onFermer,
}: {
  evenement: Evenement | null
  inscription: InscriptionEvenement | null
  nom?: string
  onFermer: () => void
}) {
  const code = inscription?.code
  return (
    <Dialog open={!!evenement && !!code} onOpenChange={(o) => !o && onFermer()}>
      <DialogContent className="[&>button]:text-white [&>button]:opacity-100 max-h-[94vh] max-w-[calc(100%-1.5rem)] gap-0 overflow-y-auto rounded-[26px] border-0 p-0 sm:max-w-[400px]">
        {evenement && code && (
          <>
            <div className="flex flex-col gap-2 bg-vert px-6 pb-6 pt-7 text-white">
              <span className="text-xs font-bold uppercase tracking-[.12em] text-bleu-clair">Billet d&apos;entrée</span>
              <DialogTitle className="pr-6 font-serif text-[26px] font-medium leading-tight">{evenement.titre}</DialogTitle>
              <span className="flex items-center gap-2 text-sm text-menthe">
                <CalendarDays className="size-4 flex-none" aria-hidden="true" />
                {[
                  majuscule(formater(debutEvenement(evenement), { weekday: "short", day: "numeric", month: "long" })),
                  horaireEvenement(evenement),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              {evenement.lieu_nom && (
                <span className="flex items-center gap-2 text-sm text-menthe">
                  <MapPin className="size-4 flex-none" aria-hidden="true" />
                  {evenement.lieu_nom}
                </span>
              )}
            </div>
            <div className="flex flex-col items-center gap-3 border-t-2 border-dashed border-bordure px-6 pb-7 pt-5 text-center">
              <CodeQr valeur={code} className="w-[220px] max-w-full" />
              <span className="select-all font-mono text-lg font-bold tracking-[.12em] text-encre">{codeLisible(code)}</span>
              {nom && <span className="text-[15px] font-semibold text-encre">{nom}</span>}
              <DialogDescription className="text-sm leading-normal text-gris">
                {inscription.user
                  ? "Montre ce code à l'entrée. Tu le retrouves dans Mon espace, rubrique Mes événements."
                  : "Faites une capture d'écran de ce billet : montrez-la à l'entrée, ou donnez simplement votre nom."}
              </DialogDescription>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
