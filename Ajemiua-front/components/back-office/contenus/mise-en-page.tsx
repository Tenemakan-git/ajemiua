"use client"

/**
 * Gabarit des écrans de contenu du bureau : page protégée par une permission de lecture,
 * états de liste (chargement, erreur, vide), élément de liste sélectionnable et carte d'édition.
 */
import { useEffect, useRef, type ReactNode } from "react"
import { ShieldAlert, type LucideIcon } from "lucide-react"
import { PageBureau } from "@/components/back-office/coque-bureau"
import { Carte, MessageErreur, Squelette, Vide } from "@/components/back-office/ui"
import { usePermissions } from "@/hooks/use-permissions"
import { cn } from "@/lib/utils"

/** `PageBureau` qui n'affiche son contenu et ses actions qu'avec le code `codeLecture` */
export function PageContenus({
  codeLecture,
  surtitre = "Publier",
  titre,
  sousTitre,
  actions,
  children,
}: {
  codeLecture: string
  surtitre?: ReactNode
  titre: ReactNode
  sousTitre?: ReactNode
  actions?: ReactNode
  children: ReactNode
}) {
  const { can } = usePermissions()
  const autorise = can(codeLecture)
  return (
    <PageBureau surtitre={surtitre} titre={titre} sousTitre={autorise ? sousTitre : undefined} actions={autorise ? actions : undefined}>
      {autorise ? (
        children
      ) : (
        <Vide
          icone={ShieldAlert}
          titre="Accès refusé"
          texte="Ton rôle ne permet pas de consulter cette page. Demande l'accès au responsable des rôles du bureau."
        />
      )}
    </PageBureau>
  )
}

/** Erreur, squelette ou message vide, sinon la liste */
export function EtatListe({
  chargement,
  erreur,
  onReessayer,
  estVide,
  vide,
  lignes = 4,
  children,
}: {
  chargement: boolean
  erreur: string | null
  onReessayer?: () => void
  estVide: boolean
  vide: ReactNode
  lignes?: number
  children: ReactNode
}) {
  if (erreur) return <MessageErreur onReessayer={onReessayer}>{erreur}</MessageErreur>
  if (chargement && estVide) return <Squelette lignes={lignes} />
  if (estVide) return <>{vide}</>
  return <>{children}</>
}

/** Message court à l'intérieur d'une carte (liste filtrée vide…) */
export function VideCompact({ icone: Icone, children }: { icone: LucideIcon; children: ReactNode }) {
  return (
    <p className="flex flex-col items-center gap-2 px-4 py-8 text-center text-sm text-gris">
      <Icone className="size-6 text-vert" strokeWidth={1.8} aria-hidden="true" />
      {children}
    </p>
  )
}

/** Ligne de liste cliquable qui ouvre l'élément dans la carte d'édition */
export function ElementListe({
  actif,
  onClick,
  debut,
  titre,
  meta,
  fin,
  label,
}: {
  actif: boolean
  onClick: () => void
  /** vignette, date… à gauche */
  debut?: ReactNode
  titre: ReactNode
  meta?: ReactNode
  fin?: ReactNode
  /** nom accessible, si le titre visible ne suffit pas */
  label?: string
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-current={actif ? "true" : undefined}
        aria-label={label}
        className={cn(
          "flex w-full min-w-0 items-center gap-3.5 rounded-2xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-bleu",
          actif ? "border-bordure bg-[#F6F9F7]" : "border-transparent hover:bg-[#F6F9F7]",
        )}
      >
        {debut}
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="line-clamp-2 text-[15px] font-bold leading-snug text-encre">{titre}</span>
          {meta && <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-gris">{meta}</span>}
        </span>
        {fin}
      </button>
    </li>
  )
}

/** Vignette carrée d'un élément de liste */
export function Vignette({ src, taille = 72 }: { src?: string | null; taille?: number }) {
  if (!src) return <span aria-hidden="true" style={{ width: taille, height: taille }} className="flex-none rounded-xl bg-[#E9F1EC]" />
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" style={{ width: taille, height: taille }} className="flex-none rounded-xl object-cover" loading="lazy" />
  )
}

/**
 * Formulaire de création ou de modification affiché dans la page (quand la maquette le montre à côté de la liste).
 * Quand `cle` change (autre élément choisi, « Nouveau »…), la carte revient à l'écran et le premier champ prend le focus.
 */
export function CarteEditeur({
  titre,
  etiquette,
  cle,
  onSubmit,
  pied,
  lectureSeule,
  className,
  children,
}: {
  titre: string
  etiquette?: ReactNode
  cle: string | number
  onSubmit: () => void
  pied?: ReactNode
  lectureSeule?: boolean
  className?: string
  children: ReactNode
}) {
  const carte = useRef<HTMLFormElement>(null)
  const premiere = useRef(true)

  useEffect(() => {
    if (premiere.current) {
      premiere.current = false
      return
    }
    const el = carte.current
    if (!el) return
    const haut = el.getBoundingClientRect().top
    if (haut < 0 || haut > window.innerHeight * 0.6) el.scrollIntoView({ behavior: "smooth", block: "start" })
    el.querySelector<HTMLElement>("input:not([type=file]):not([tabindex='-1']), textarea, select")?.focus({ preventScroll: true })
  }, [cle])

  return (
    <Carte className={cn("p-5 sm:p-7", className)}>
      <form
        ref={carte}
        noValidate
        className="flex scroll-mt-24 flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit()
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-[26px] font-medium leading-tight text-encre">{titre}</h2>
          {etiquette}
        </div>
        <fieldset disabled={lectureSeule} className="flex min-w-0 flex-col gap-5">
          {children}
        </fieldset>
        {pied && <div className="flex flex-wrap justify-end gap-2.5">{pied}</div>}
      </form>
    </Carte>
  )
}

/** « 12 / 30 caractères », en rouge au-delà de la limite */
export function aideLongueur(valeur: string, max: number): { aide: string; erreur: string | null } {
  const n = valeur.trim().length
  return {
    aide: `${n} / ${max} caractères`,
    erreur: n > max ? `${n} / ${max} caractères : raccourcis le titre` : null,
  }
}

