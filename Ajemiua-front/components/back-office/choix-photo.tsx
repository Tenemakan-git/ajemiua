"use client"

import { useRef } from "react"
import { Camera, Loader2, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { Avatar, BoutonIcone } from "./ui"

const MAX_PHOTO = 10 * 1024 * 1024

/**
 * Photo de profil : avatar, bouton pour en choisir une autre et bouton pour la retirer.
 * Utilisé par le bureau (fiche d'un membre) et par Mon espace (profil).
 */
export function ChoixPhoto({
  nom,
  photo,
  enCours,
  desactive,
  onChoisir,
  onRetirer,
  onErreur,
  taille = 72,
  className,
}: {
  nom: string
  photo?: string | null
  enCours?: boolean
  desactive?: boolean
  onChoisir: (fichier: File) => void
  onRetirer?: () => void
  /** fichier refusé avant envoi (pas une image, trop lourd) */
  onErreur?: (message: string) => void
  taille?: number
  className?: string
}) {
  const entree = useRef<HTMLInputElement>(null)
  const bloque = desactive || enCours

  return (
    <div className={cn("flex items-center gap-4", className)}>
      <span className="relative flex-none">
        <Avatar nom={nom} photo={photo} taille={taille} />
        {enCours && (
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
            <Loader2 className="size-5 animate-spin text-white" aria-hidden="true" />
            <span className="sr-only">Envoi de la photo…</span>
          </span>
        )}
      </span>
      <span className="flex flex-col gap-2">
        <span className="flex items-center gap-2">
          <button
            type="button"
            disabled={bloque}
            onClick={() => entree.current?.click()}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-bordure bg-white px-4 text-sm font-semibold text-vert hover:border-vert disabled:pointer-events-none disabled:opacity-60"
          >
            <Camera className="size-4" strokeWidth={1.9} aria-hidden="true" />
            {photo ? "Changer la photo" : "Ajouter une photo"}
          </button>
          {photo && onRetirer && (
            <BoutonIcone icone={Trash2} danger label="Retirer la photo" className="size-[38px]" disabled={bloque} onClick={onRetirer} />
          )}
        </span>
        <span className="text-[13px] text-gris">JPG ou PNG, 10 Mo maximum.</span>
      </span>
      <input
        ref={entree}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ""
          if (!f) return
          if (!f.type.startsWith("image/")) return onErreur?.("Choisis une image (JPG ou PNG).")
          if (f.size > MAX_PHOTO) return onErreur?.("La photo dépasse 10 Mo.")
          onChoisir(f)
        }}
      />
    </div>
  )
}
