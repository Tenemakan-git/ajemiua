import type { ComponentProps, ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { cva, type VariantProps } from "class-variance-authority"
import { DataService } from "@/lib/api/data"
import { formater, majuscule } from "@/lib/dates"
import { cn } from "@/lib/utils"

export const CONTENEUR = "mx-auto w-full max-w-[1280px] px-5 sm:px-10"

/** Étoile khatam à huit branches */
export function Khatam({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("size-3.5 flex-none", className)}>
      <g fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="6" y="6" width="12" height="12" />
        <rect x="6" y="6" width="12" height="12" transform="rotate(45 12 12)" />
      </g>
    </svg>
  )
}

export function Surtitre({
  children,
  clair,
  className,
}: {
  children: ReactNode
  clair?: boolean
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 text-[13px] font-bold uppercase tracking-[.14em]",
        clair ? "text-bleu-clair" : "text-surtitre",
        className,
      )}
    >
      <Khatam />
      {children}
    </span>
  )
}

export function Titre({ children, className }: { children: ReactNode; className?: string }) {
  return (
    // leading en dernier : tailwind-merge l'effacerait derrière une taille de texte
    <h2 className={cn("font-serif font-medium", className ?? "text-[clamp(34px,3.8vw,52px)]", "leading-[1.08]")}>
      {children}
    </h2>
  )
}

/** Motif de khatams en filigrane, sur les fonds verts */
export function MotifKhatam({ id }: { id: string }) {
  return (
    <svg aria-hidden="true" className="absolute inset-0 size-full opacity-[.06]">
      <defs>
        <pattern id={id} width="64" height="64" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="#FFFFFF" strokeWidth="1.2">
            <rect x="16" y="16" width="32" height="32" />
            <rect x="16" y="16" width="32" height="32" transform="rotate(45 32 32)" />
            <circle cx="32" cy="32" r="6" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}

export const styleBouton = cva(
  "inline-flex items-center justify-center gap-2.5 rounded-full text-center font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bleu disabled:opacity-60",
  {
    variants: {
      variante: {
        vert: "bg-vert text-white hover:bg-ajemiua-accent",
        blanc: "bg-white text-vert hover:bg-bleu-pale",
        bleu: "bg-bleu-fonce text-white hover:bg-surtitre",
        contour: "border border-vert text-vert hover:bg-vert hover:text-white",
        contourClair: "border border-white/45 font-semibold text-white hover:bg-white/10",
        discret: "border border-bordure font-semibold text-vert hover:border-vert",
      },
      taille: {
        sm: "min-h-[46px] px-[22px] text-sm",
        md: "min-h-[52px] px-[26px] text-[15px]",
        lg: "min-h-14 px-[30px] text-base",
      },
    },
    defaultVariants: { variante: "vert", taille: "md" },
  },
)

type StyleBouton = VariantProps<typeof styleBouton>

export function LienBouton({ variante, taille, className, ...props }: ComponentProps<typeof Link> & StyleBouton) {
  return <Link className={cn(styleBouton({ variante, taille }), className)} {...props} />
}

export function Bouton({
  variante,
  taille,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & StyleBouton) {
  return <button type={type} className={cn(styleBouton({ variante, taille }), className)} {...props} />
}

/** Filtre en pastille */
export function Pastille({ actif, className, ...props }: ComponentProps<"button"> & { actif: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={actif}
      className={cn(
        "inline-flex min-h-[42px] items-center gap-2 rounded-full border px-[18px] text-sm font-semibold transition-colors",
        actif ? "border-vert bg-vert text-white" : "border-bordure bg-white text-texte hover:border-vert",
        className,
      )}
      {...props}
    />
  )
}

/** Image qui remplit son conteneur (lequel doit être positionné) */
export function Photo({
  src,
  alt = "",
  className,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  priority,
  position,
}: {
  src: string
  alt?: string
  className?: string
  sizes?: string
  priority?: boolean
  /** object-position, quand le cadrage dépend de la photo */
  position?: string
}) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={cn("object-cover", className)}
      style={position ? { objectPosition: position } : undefined}
    />
  )
}

/** Les photos du site commencent par /images/ ; les autres viennent de l'API */
export const urlMedia = (chemin: string) =>
  chemin.startsWith("/images/") ? chemin : DataService.getMediaUrl(chemin)

/** Petit calendrier éphéméride */
export function BlocDate({ date, grand, className }: { date: string; grand?: boolean; className?: string }) {
  const agrafe = "absolute top-1 h-2 w-[5px] -translate-x-1/2 rounded-[3px] bg-white/75"
  return (
    <time
      dateTime={date}
      className={cn(
        "relative flex flex-none flex-col overflow-hidden rounded-xl border border-bordure bg-white text-center leading-none shadow-[0_8px_20px_rgba(11,74,49,.16)]",
        grand ? "w-20" : "w-[62px]",
        className,
      )}
    >
      <span aria-hidden="true" className={cn(agrafe, "left-1/4")} />
      <span aria-hidden="true" className={cn(agrafe, "left-3/4")} />
      <span className="bg-bleu-fonce pb-1 pt-3.5 text-[11px] font-bold uppercase tracking-[.08em] text-white">
        {formater(date, { month: "short" })}
      </span>
      <strong className={cn("pb-0.5 pt-1.5 text-encre", grand ? "text-[34px]" : "text-[26px]")}>
        {formater(date, { day: "numeric" })}
      </strong>
      <span className="pb-1.5 text-[11px] font-semibold text-gris">
        {majuscule(formater(date, { weekday: grand ? "long" : "short" }))}
      </span>
    </time>
  )
}

/** Visages de membres, en cercles superposés */
export function Visages({ photos }: { photos: string[] }) {
  return (
    <span aria-hidden="true" className="flex flex-none">
      {photos.map((src, i) => (
        <Image
          key={src}
          src={src}
          alt=""
          width={40}
          height={40}
          className={cn(
            "size-[38px] rounded-full border-[3px] border-vert object-cover object-[50%_22%]",
            i > 0 && "-ml-3",
          )}
        />
      ))}
    </span>
  )
}

export function FilAriane({ page, clair }: { page: string; clair?: boolean }) {
  return (
    <nav aria-label="Fil d’Ariane" className={cn("text-sm", clair ? "text-menthe-fonce" : "text-[#5E7A6B]")}>
      <Link href="/" className="hover:underline">
        Accueil
      </Link>
      <span aria-hidden="true" className="mx-2.5 opacity-60">
        /
      </span>
      <span aria-current="page" className={clair ? "text-white" : "text-vert"}>
        {page}
      </span>
    </nav>
  )
}

export function Message({ children }: { children: ReactNode }) {
  return <p className="w-full rounded-[20px] bg-brume px-6 py-10 text-center text-base text-gris">{children}</p>
}

export function NoteExemple({ visible }: { visible: boolean }) {
  if (!visible) return null
  return (
    <p className="text-center text-[13px] text-discret">
      Contenu d’exemple : l’API ne renvoie pas encore de données. Jamais affiché en production.
    </p>
  )
}
