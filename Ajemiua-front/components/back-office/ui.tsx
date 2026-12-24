"use client"

/**
 * Briques communes du back-office (espace bureau et Mon espace).
 * Chaque écran les compose : ne pas recopier ces styles dans les pages.
 */
import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react"
import Link from "next/link"
import { AlertCircle, Check, Search, Upload, type LucideIcon } from "lucide-react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { formater, majuscule } from "@/lib/dates"
import { cn } from "@/lib/utils"

export { Bouton, LienBouton, Surtitre } from "@/components/site/elements"

/* ------------------------------------------------------------------ surfaces */

export function Carte({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("min-w-0 rounded-[22px] border border-trait bg-white", className)} {...props} />
}

/** Titre de carte, avec un lien ou une action à droite */
export function TitreCarte({
  titre,
  lien,
  action,
  className,
  niveau = 2,
}: {
  titre: ReactNode
  lien?: { href: string; label: string }
  action?: ReactNode
  className?: string
  niveau?: 2 | 3
}) {
  const Balise = niveau === 2 ? "h2" : "h3"
  return (
    <div className={cn("flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1", className)}>
      <Balise className={cn("font-serif font-medium text-encre", niveau === 2 ? "text-2xl" : "text-xl")}>{titre}</Balise>
      {lien && (
        <Link href={lien.href} className="text-sm font-bold text-vert hover:text-surtitre">
          {lien.label}
        </Link>
      )}
      {action}
    </div>
  )
}

/* ------------------------------------------------------------------ boutons */

/** Bouton carré à icône seule : `label` est obligatoire, c'est son nom accessible */
export function BoutonIcone({
  icone: Icone,
  label,
  className,
  danger,
  type = "button",
  ...props
}: ComponentProps<"button"> & { icone: LucideIcon; label: string; danger?: boolean }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-10 flex-none items-center justify-center rounded-full border border-bordure bg-white transition-colors disabled:opacity-50",
        danger ? "text-[#9A2D1F] hover:border-[#9A2D1F] hover:bg-[#FBE7E4]" : "text-vert hover:border-vert",
        className,
      )}
      {...props}
    >
      <Icone className="size-[17px]" strokeWidth={1.9} aria-hidden="true" />
    </button>
  )
}

/* ------------------------------------------------------------------ étiquettes */

const TONS = {
  ok: "bg-[#E2F3EA] text-[#0B5E3B]",
  bleu: "bg-bleu-pale text-surtitre",
  or: "bg-[#F7EEDC] text-[#7A5418]",
  gris: "bg-[#EEF2EF] text-gris",
  rouge: "bg-[#FBE7E4] text-[#9A2D1F]",
} as const
export type Ton = keyof typeof TONS

export function Etiquette({
  ton = "gris",
  point,
  className,
  children,
}: {
  ton?: Ton
  point?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold",
        TONS[ton],
        className,
      )}
    >
      {point && <span aria-hidden="true" className="size-[7px] rounded-full bg-current" />}
      {children}
    </span>
  )
}

/* ------------------------------------------------------------------ onglets */

export interface Onglet<C extends string> {
  cle: C
  label: string
  nombre?: number
}

/** Boutons au bas d'une carte de formulaire (p-5 sm:p-[26px]) ; restent visibles quand on défile */
export function PiedFormulaire({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 -mx-5 -mb-5 flex flex-wrap items-center justify-end gap-2.5 rounded-b-[22px] border-t border-[#EEF2EF] bg-white px-5 py-3.5 sm:-mx-[26px] sm:-mb-[26px] sm:px-[26px]">
      {children}
    </div>
  )
}

/** Onglets en pastille ; sur téléphone ils restent sur une ligne qui défile */
export function Onglets<C extends string>({
  onglets,
  actif,
  onChange,
  label,
  className,
}: {
  onglets: Onglet<C>[]
  actif: C
  onChange: (cle: C) => void
  label: string
  className?: string
}) {
  // Sur téléphone la barre défile : l'onglet actif reste visible
  const barre = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const b = barre.current
    const o = b?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (b && o) b.scrollLeft = o.offsetLeft - b.offsetLeft - 5
  }, [actif])
  return (
    <div
      ref={barre}
      role="tablist"
      aria-label={label}
      className={cn(
        "flex w-full max-w-full gap-1.5 overflow-x-auto rounded-2xl border border-trait bg-white p-[5px] [scrollbar-width:none] sm:w-fit sm:flex-wrap sm:rounded-[26px]",
        className,
      )}
    >
      {onglets.map((o) => {
        const on = o.cle === actif
        return (
          <button
            key={o.cle}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.cle)}
            className={cn(
              "inline-flex min-h-10 flex-none items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
              on ? "bg-vert text-white" : "text-gris hover:text-vert",
            )}
          >
            {o.label}
            {o.nombre !== undefined && (
              <span className={cn("rounded-full px-2 py-0.5 text-xs", on ? "bg-white/20 text-white" : "bg-[#EEF2EF] text-gris")}>
                {o.nombre}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ personnes */

const FONDS_AVATAR = ["bg-vert", "bg-bleu-fonce", "bg-surtitre", "bg-[#7A5418]"]

export function initiales(nom: string): string {
  return nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m[0])
    .join("")
    .toUpperCase()
}

export function Avatar({
  nom,
  photo,
  taille = 36,
  className,
}: {
  nom: string
  photo?: string | null
  taille?: number
  className?: string
}) {
  const style = { width: taille, height: taille, fontSize: Math.max(11, Math.round(taille / 3)) }
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photo} alt="" style={style} className={cn("flex-none rounded-full object-cover", className)} />
  }
  const fond = FONDS_AVATAR[[...nom].reduce((s, c) => s + c.charCodeAt(0), 0) % FONDS_AVATAR.length]
  return (
    <span
      aria-hidden="true"
      style={style}
      className={cn("inline-flex flex-none items-center justify-center rounded-full font-bold text-white", fond, className)}
    >
      {initiales(nom) || "?"}
    </span>
  )
}

/* ------------------------------------------------------------------ dates et jauges */

/** Petit calendrier : mois en bleu, jour, jour de la semaine */
export function MiniDate({ date, taille = 56, className }: { date: string; taille?: number; className?: string }) {
  return (
    <time
      dateTime={date}
      style={{ width: taille }}
      className={cn("flex flex-none flex-col overflow-hidden rounded-xl border border-bordure bg-white text-center leading-none", className)}
    >
      <span className="bg-bleu-fonce py-[5px] text-[10px] font-bold uppercase tracking-[.08em] text-white">
        {formater(date, { month: "short" }).replace(".", "")}
      </span>
      <strong className="pb-0.5 pt-1.5 text-encre" style={{ fontSize: taille / 2 }}>
        {formater(date, { day: "2-digit" })}
      </strong>
      <span className="pb-1.5 text-[11px] text-gris">{majuscule(formater(date, { weekday: "short" }))}</span>
    </time>
  )
}

/** Jauge de remplissage (places, quota…) */
export function Jauge({ valeur, max, label, className }: { valeur: number; max: number; label?: string; className?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((valeur / max) * 100)) : 0
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <span
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={valeur}
        aria-label={label}
        className="h-1.5 max-w-[220px] flex-1 overflow-hidden rounded-full bg-[#E9F1EC]"
      >
        <span className="block h-full rounded-full bg-bleu" style={{ width: `${pct}%` }} />
      </span>
      {label && <span className="whitespace-nowrap text-[13px] font-semibold text-texte">{label}</span>}
    </span>
  )
}

/* ------------------------------------------------------------------ formulaires */

export const CLASSE_SAISIE =
  "w-full min-h-12 rounded-xl border border-bordure bg-white px-3.5 text-[15px] font-medium text-encre placeholder:text-discret focus:outline-2 focus:outline-offset-1 focus:outline-bleu disabled:bg-brume"

export const CLASSE_ZONE_TEXTE = cn(CLASSE_SAISIE, "min-h-[130px] resize-y py-3 leading-relaxed")

/** Libellé + champ + aide ou erreur. L'enfant reçoit l'id via `children(id)` ou le libellé englobe le champ. */
export function Champ({
  label,
  aide,
  erreur,
  requis,
  className,
  children,
}: {
  label: ReactNode
  aide?: ReactNode
  erreur?: string | null
  requis?: boolean
  className?: string
  children: (id: string) => ReactNode
}) {
  const id = useId()
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <label htmlFor={id} className="text-sm font-semibold text-encre">
        {label}
        {requis && <span className="text-[#9A2D1F]"> *</span>}
      </label>
      {children(id)}
      {erreur ? (
        <span className="text-[13px] font-medium text-[#9A2D1F]">{erreur}</span>
      ) : (
        aide && <span className="text-[13px] font-medium text-gris">{aide}</span>
      )}
    </div>
  )
}

/** Interrupteur oui / non */
export function Interrupteur({
  actif,
  onChange,
  label,
  disabled,
}: {
  actif: boolean
  onChange: (valeur: boolean) => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={actif}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!actif)}
      className={cn(
        "relative h-7 w-[46px] flex-none rounded-full transition-colors disabled:opacity-50",
        actif ? "bg-vert" : "bg-[#C3CFC8]",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-[3px] size-[22px] rounded-full bg-white shadow transition-[left]",
          actif ? "left-[21px]" : "left-[3px]",
        )}
      />
    </button>
  )
}

/** Case à cocher ronde-carrée, au style du bureau */
export function Coche({
  coche,
  onChange,
  label,
  disabled,
}: {
  coche: boolean
  onChange: (valeur: boolean) => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={coche}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!coche)}
      className={cn(
        "inline-flex size-5 flex-none items-center justify-center rounded-md border-[1.5px] transition-colors disabled:opacity-50",
        coche ? "border-vert bg-vert text-white" : "border-[#B9C7BF] bg-white",
      )}
    >
      {coche && <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />}
    </button>
  )
}

/** Zone de dépôt de fichiers (glisser-déposer ou clic) */
export function ZoneDepot({
  accept,
  multiple,
  onFichiers,
  titre = "Glissez vos fichiers ici",
  aide,
  className,
}: {
  accept?: string
  multiple?: boolean
  onFichiers: (fichiers: File[]) => void
  titre?: string
  aide?: string
  className?: string
}) {
  const entree = useRef<HTMLInputElement>(null)
  const [survol, setSurvol] = useState(false)
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setSurvol(true)
      }}
      onDragLeave={() => setSurvol(false)}
      onDrop={(e) => {
        e.preventDefault()
        setSurvol(false)
        const fichiers = Array.from(e.dataTransfer.files)
        if (fichiers.length) onFichiers(multiple ? fichiers : fichiers.slice(0, 1))
      }}
      className={cn(
        "flex flex-col items-center justify-center gap-2.5 rounded-[18px] border-[1.5px] border-dashed p-6 text-center text-sm text-gris transition-colors",
        survol ? "border-bleu bg-bleu-pale" : "border-[#9FBCAD] bg-[#F6F9F7]",
        className,
      )}
    >
      <Upload className="size-6 text-bleu-fonce" strokeWidth={1.8} aria-hidden="true" />
      <span className="font-semibold text-encre">{titre}</span>
      {aide && <span>{aide}</span>}
      <button
        type="button"
        onClick={() => entree.current?.click()}
        className="min-h-10 rounded-full border border-bordure bg-white px-4 text-sm font-bold text-vert hover:border-vert"
      >
        Choisir {multiple ? "des fichiers" : "un fichier"}
      </button>
      <input
        ref={entree}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const fichiers = Array.from(e.target.files ?? [])
          if (fichiers.length) onFichiers(fichiers)
          e.target.value = ""
        }}
      />
    </div>
  )
}

/** Champ de recherche arrondi */
export function Recherche({
  valeur,
  onChange,
  placeholder,
  label = "Rechercher",
  className,
}: {
  valeur: string
  onChange: (v: string) => void
  placeholder?: string
  label?: string
  className?: string
}) {
  return (
    <label
      className={cn(
        "flex min-h-11 min-w-0 items-center gap-2.5 rounded-full border border-trait bg-white px-3.5 text-gris focus-within:outline-2 focus-within:outline-bleu",
        className,
      )}
    >
      <Search className="size-[18px] flex-none" strokeWidth={1.9} aria-hidden="true" />
      <input
        type="search"
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="min-w-0 flex-1 bg-transparent text-sm text-encre outline-none"
      />
    </label>
  )
}

/* ------------------------------------------------------------------ tableaux */

export interface Colonne<T> {
  cle: string
  titre: ReactNode
  rendu: (ligne: T) => ReactNode
  className?: string
  /** masquée sous 760 px */
  secondaire?: boolean
}

/** Tableau de données ; sur téléphone il défile de gauche à droite dans son cadre */
export function Tableau<T>({
  colonnes,
  lignes,
  cle,
  largeurMin = 760,
  vide,
  className,
}: {
  colonnes: Colonne<T>[]
  lignes: T[]
  cle: (ligne: T) => string | number
  largeurMin?: number
  vide?: ReactNode
  className?: string
}) {
  if (lignes.length === 0 && vide) return <>{vide}</>
  return (
    <div className={cn("relative overflow-x-auto rounded-[22px] border border-trait bg-white", className)}>
      <table className="w-full border-separate border-spacing-0 text-sm" style={{ minWidth: largeurMin }}>
        <thead>
          <tr>
            {colonnes.map((c) => (
              <th
                key={c.cle}
                scope="col"
                className={cn(
                  "whitespace-nowrap border-b border-trait bg-[#F6F9F7] px-4 py-3 text-left text-xs font-bold uppercase tracking-[.06em] text-gris",
                  c.className,
                )}
              >
                {c.titre}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lignes.map((l) => (
            <tr key={cle(l)} className="group">
              {colonnes.map((c) => (
                <td
                  key={c.cle}
                  className={cn(
                    "border-b border-[#EEF2EF] px-4 py-3 align-middle text-[#26362E] group-last:border-b-0 group-hover:bg-[#FAFCFB]",
                    c.className,
                  )}
                >
                  {c.rendu(l)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* ------------------------------------------------------------------ états */

export function Vide({
  icone: Icone,
  titre,
  texte,
  action,
  className,
}: {
  icone: LucideIcon
  titre: string
  texte?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-[22px] border border-dashed border-bordure bg-white px-6 py-12 text-center",
        className,
      )}
    >
      <span className="inline-flex size-12 items-center justify-center rounded-full bg-brume text-vert">
        <Icone className="size-6" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <p className="font-serif text-xl text-encre">{titre}</p>
      {texte && <p className="max-w-md text-sm text-gris">{texte}</p>}
      {action}
    </div>
  )
}

export function MessageErreur({ children, onReessayer }: { children: ReactNode; onReessayer?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#F2C9C2] bg-[#FBE7E4] px-4 py-3 text-sm text-[#7A2418]">
      <AlertCircle className="size-5 flex-none" strokeWidth={1.9} aria-hidden="true" />
      <span className="min-w-0 flex-1">{children}</span>
      {onReessayer && (
        <button type="button" onClick={onReessayer} className="font-bold underline underline-offset-2">
          Réessayer
        </button>
      )}
    </div>
  )
}

/** Lignes grises pendant le chargement */
export function Squelette({ lignes = 4, className }: { lignes?: number; className?: string }) {
  return (
    <div aria-busy="true" aria-label="Chargement" className={cn("flex flex-col gap-3", className)}>
      {Array.from({ length: lignes }, (_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-2xl bg-[#E9F1EC]" />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ panneau de formulaire */

/** Panneau latéral pour créer ou modifier un élément (plein écran sur téléphone) */
export function PanneauFormulaire({
  ouvert,
  onOuvertChange,
  titre,
  description,
  pied,
  onSubmit,
  children,
  large,
}: {
  ouvert: boolean
  onOuvertChange: (v: boolean) => void
  titre: string
  description?: string
  pied: ReactNode
  onSubmit: () => void
  children: ReactNode
  large?: boolean
}) {
  return (
    <Sheet open={ouvert} onOpenChange={onOuvertChange}>
      <SheetContent
        side="right"
        className={cn("flex w-full flex-col gap-0 bg-[#F4F7F5] p-0 sm:max-w-[560px]", large && "sm:max-w-[760px]")}
      >
        <SheetHeader className="border-b border-trait bg-white px-6 py-5 text-left">
          <SheetTitle className="font-serif text-[26px] font-medium text-encre">{titre}</SheetTitle>
          {description && <SheetDescription className="text-sm text-gris">{description}</SheetDescription>}
        </SheetHeader>
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(e) => {
            e.preventDefault()
            onSubmit()
          }}
        >
          <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-6">{children}</div>
          <div className="flex flex-wrap justify-end gap-2.5 border-t border-trait bg-white px-6 py-4">{pied}</div>
        </form>
      </SheetContent>
    </Sheet>
  )
}
