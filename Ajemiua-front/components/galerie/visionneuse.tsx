"use client"

import { useEffect, useRef } from "react"
import Image from "next/image"
import { ChevronLeft, ChevronRight, Download, Play, Share2, X } from "lucide-react"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { dateLongue } from "@/lib/dates"
import { cn } from "@/lib/utils"
import type { GalerieMedia } from "@/types"
import { sourceMedia } from "./outils"

const rond =
  "inline-flex size-12 flex-none items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-30"

/** Visionneuse plein écran : flèches du clavier, vignettes, partage et téléchargement */
export function Visionneuse({
  medias,
  index,
  onChanger,
  onFermer,
  onPartager,
}: {
  medias: GalerieMedia[]
  index: number | null
  onChanger: (i: number) => void
  onFermer: () => void
  onPartager: (m: GalerieMedia) => void
}) {
  const media = index !== null ? medias[index] : null
  const vignettes = useRef<HTMLDivElement>(null)
  const total = medias.length

  useEffect(() => {
    if (index === null) return
    const touche = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" && index < total - 1) onChanger(index + 1)
      if (e.key === "ArrowLeft" && index > 0) onChanger(index - 1)
    }
    window.addEventListener("keydown", touche)
    return () => window.removeEventListener("keydown", touche)
  }, [index, total, onChanger])

  useEffect(() => {
    if (index === null) return
    vignettes.current
      ?.querySelector<HTMLElement>(`[data-index="${index}"]`)
      ?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" })
  }, [index])

  // Balayage sur téléphone
  const depart = useRef<number | null>(null)

  const source = media ? sourceMedia(media) : null
  const legende = media ? media.description?.trim() || media.titre : ""

  return (
    <Dialog open={!!media} onOpenChange={(ouvert) => !ouvert && onFermer()}>
      <DialogContent
        showCloseButton={false}
        className="flex h-[100dvh] max-h-none w-screen max-w-none flex-col gap-0 overflow-hidden rounded-none border-0 bg-[#061F15] p-0 text-white sm:max-w-none"
        onTouchStart={(e) => (depart.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (depart.current === null || index === null) return
          const ecart = e.changedTouches[0].clientX - depart.current
          if (ecart < -50 && index < total - 1) onChanger(index + 1)
          if (ecart > 50 && index > 0) onChanger(index - 1)
          depart.current = null
        }}
      >
        {media && source && index !== null && (
          <>
            {media.type === "photo" && (
              <Image
                src={source}
                alt=""
                aria-hidden="true"
                fill
                sizes="40vw"
                className="scale-125 object-cover opacity-35 blur-[40px] saturate-[.8]"
              />
            )}
            <div className="relative flex items-center justify-between gap-4 px-4 py-4 sm:px-8 sm:py-[22px]">
              <div className="flex min-w-0 flex-col gap-0.5">
                <DialogTitle className="truncate text-[13px] font-bold uppercase tracking-[.12em] text-bleu-clair">
                  {media.titre}
                </DialogTitle>
                {media.created_at && <span className="text-[15px] text-menthe">{dateLongue(media.created_at)}</span>}
              </div>
              <span className="hidden text-[15px] text-menthe sm:block">
                {index + 1} / {total}
              </span>
              <div className="flex flex-none gap-2.5">
                <button type="button" aria-label="Partager" className={rond} onClick={() => onPartager(media)}>
                  <Share2 className="size-[18px]" />
                </button>
                <a href={source} download target="_blank" rel="noreferrer" aria-label="Télécharger" className={rond}>
                  <Download className="size-[18px]" />
                </a>
                <DialogClose
                  aria-label="Fermer"
                  className="inline-flex size-12 items-center justify-center rounded-full bg-white text-vert transition-colors hover:bg-bleu-pale"
                >
                  <X className="size-5" />
                </DialogClose>
              </div>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center gap-7 px-4 sm:px-8">
              <button
                type="button"
                aria-label="Photo précédente"
                className={cn(rond, "max-sm:hidden")}
                disabled={index === 0}
                onClick={() => onChanger(index - 1)}
              >
                <ChevronLeft className="size-5" />
              </button>
              <div className="relative size-full max-w-[1000px]">
                {media.type === "video" ? (
                  <video
                    key={source}
                    src={source}
                    controls
                    autoPlay
                    playsInline
                    className="absolute inset-0 m-auto max-h-full max-w-full rounded-2xl shadow-[0_30px_80px_rgba(0,0,0,.5)]"
                  />
                ) : (
                  <Image
                    key={source}
                    src={source}
                    alt={legende}
                    fill
                    sizes="(min-width: 1080px) 1000px, 100vw"
                    className="object-contain drop-shadow-[0_30px_80px_rgba(0,0,0,.5)]"
                  />
                )}
              </div>
              <button
                type="button"
                aria-label="Photo suivante"
                className={cn(rond, "max-sm:hidden")}
                disabled={index === total - 1}
                onClick={() => onChanger(index + 1)}
              >
                <ChevronRight className="size-5" />
              </button>
            </div>

            <div className="relative flex flex-col items-center gap-4 px-4 pb-[26px] pt-[22px] sm:px-8">
              <DialogDescription className="line-clamp-2 max-w-[48em] text-center font-serif text-lg text-white sm:text-[22px]">
                {legende}
                <span className="sr-only">
                  {" "}
                  ({index + 1} sur {total})
                </span>
              </DialogDescription>
              <div ref={vignettes} className="flex max-w-full gap-2.5 overflow-x-auto p-1.5 [scrollbar-width:none]">
                {medias.map((m, i) => {
                  const s = sourceMedia(m)
                  return (
                    <button
                      key={m.id}
                      type="button"
                      data-index={i}
                      aria-label={`Voir « ${m.titre} »`}
                      aria-current={i === index}
                      onClick={() => onChanger(i)}
                      className={cn(
                        "relative h-16 w-[92px] flex-none overflow-hidden rounded-[10px] bg-white/10 transition-opacity",
                        i === index ? "outline outline-[3px] outline-offset-2 outline-bleu-clair" : "opacity-50 hover:opacity-80",
                      )}
                    >
                      {m.type === "photo" && s ? (
                        <Image src={s} alt="" fill sizes="92px" className="object-cover" />
                      ) : (
                        <Play className="absolute inset-0 m-auto size-5" aria-hidden="true" />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
