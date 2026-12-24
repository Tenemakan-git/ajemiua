"use client"

import { createContext, useContext, useEffect, type ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { BookOpen, CalendarCheck, Clock, CreditCard, House, LayoutDashboard, LogOut, UserRound, type LucideIcon } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { usePermissions } from "@/hooks/use-permissions"
import { LOGO, NAVIGATION } from "@/lib/site"
import { cn } from "@/lib/utils"
import type { User } from "@/types"
import { Avatar } from "../ui"

/* ------------------------------------------------------------------ contexte */

interface EspaceMembre {
  user: User
  /** membre du bureau (administrateur ou au moins une permission) */
  estBureau: boolean
}

const ContexteMembre = createContext<EspaceMembre | null>(null)

/** Le membre connecté, dans les pages de /profil (la coque garantit qu'il existe) */
export function useEspaceMembre(): EspaceMembre {
  const valeur = useContext(ContexteMembre)
  if (!valeur) throw new Error("useEspaceMembre doit être utilisé dans <CoqueMembre>")
  return valeur
}

/** « Inscrit » ou « Inscrite », selon le genre connu du membre */
export function accorder(user: Pick<User, "genre"> | null | undefined, masculin: string, feminin: string) {
  return user?.genre === "F" ? feminin : masculin
}

/* ------------------------------------------------------------------ navigation */

interface EntreeMembre {
  label: string
  /** libellé court de la barre du bas, sur téléphone */
  court: string
  href: string
  icone: LucideIcon
}

const ONGLETS: EntreeMembre[] = [
  { label: "Mon espace", court: "Accueil", href: "/profil", icone: House },
  { label: "Ma carte", court: "Ma carte", href: "/profil/carte", icone: CreditCard },
  { label: "Mes événements", court: "Événements", href: "/profil/evenements", icone: CalendarCheck },
  { label: "Mon profil", court: "Profil", href: "/profil/infos", icone: UserRound },
]

/** Barre du bas (téléphone) : Ma carte est dans l'en-tête ; on y ajoute la prière et la bibliothèque */
const BARRE_BAS: EntreeMembre[] = [
  ONGLETS[0],
  ONGLETS[2],
  { label: "Prière", court: "Prière", href: "/prayer-spaces", icone: Clock },
  { label: "Ressources", court: "Ressources", href: "/resources", icone: BookOpen },
  ONGLETS[3],
]

const estActif = (chemin: string, href: string) => (href === "/profil" ? chemin === href : chemin.startsWith(href))

/** Ordinateur et tablette : bandeau vert, liens du site, puis les onglets de Mon espace */
function EnteteLarge({ user, estBureau, onDeconnexion }: EspaceMembre & { onDeconnexion: () => void }) {
  const chemin = usePathname()
  return (
    <section className="hidden bg-vert text-white md:block">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-[1280px] items-center gap-5 px-10 py-3.5">
          <Link href="/" className="flex flex-none items-center gap-3">
            <Image src={LOGO} alt="" width={46} height={46} className="size-[46px] rounded-full bg-white object-contain" />
            <span className="text-lg font-bold tracking-[.08em]">AJEMIUA</span>
          </Link>
          <nav aria-label="Site public" className="ml-4 hidden gap-1 text-sm font-medium xl:flex">
            {NAVIGATION.slice(1).map(({ nom, href }) => (
              <Link key={href} href={href} className="rounded-full px-2.5 py-2 text-menthe hover:bg-white/10 hover:text-white">
                {nom}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2.5">
            {estBureau && (
              <Link
                href="/dashboard"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-vert hover:bg-bleu-pale"
              >
                <LayoutDashboard className="size-4" strokeWidth={1.9} aria-hidden="true" />
                Espace bureau
              </Link>
            )}
            <span className="inline-flex items-center gap-2.5 rounded-full bg-white/10 py-1 pl-1 pr-4">
              <Avatar nom={`${user.prenom} ${user.nom}`} photo={user.photo} taille={34} className="ring-2 ring-white/30" />
              <span className="text-sm font-semibold">{user.prenom}</span>
            </span>
            <button
              type="button"
              onClick={onDeconnexion}
              aria-label="Se déconnecter"
              title="Se déconnecter"
              className="inline-flex size-[42px] items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <LogOut className="size-[18px]" strokeWidth={1.9} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
      <nav aria-label="Mon espace" className="mx-auto flex max-w-[1280px] gap-7 px-10">
        {ONGLETS.map(({ label, href, icone: Icone }) => {
          const on = estActif(chemin, href)
          return (
            <Link
              key={href}
              href={href}
              aria-current={on ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-2 border-b-[3px] px-1 py-3.5 text-[15px] font-semibold transition-colors",
                on ? "border-white text-white" : "border-transparent text-[#B9D0C3] hover:text-white",
              )}
            >
              <Icone className="size-[18px]" strokeWidth={1.9} aria-hidden="true" />
              {label}
            </Link>
          )
        })}
      </nav>
    </section>
  )
}

/** Téléphone : en-tête clair et simple */
function EnteteTelephone({ estBureau, onDeconnexion }: { estBureau: boolean; onDeconnexion: () => void }) {
  return (
    <header className="flex items-center gap-2.5 border-b border-trait bg-white px-5 py-3 md:hidden">
      <Link href="/" className="flex items-center gap-2.5">
        <Image src={LOGO} alt="" width={38} height={38} className="size-[38px] rounded-full border border-trait object-contain" />
        <span className="font-bold tracking-[.08em] text-vert">AJEMIUA</span>
      </Link>
      <div className="ml-auto flex items-center gap-2">
        <Link
          href="/profil/carte"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-vert px-3.5 text-[13px] font-bold text-white"
        >
          <CreditCard className="size-4" strokeWidth={1.9} aria-hidden="true" />
          Ma carte
        </Link>
        {estBureau && (
          <Link
            href="/dashboard"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-bordure px-3.5 text-[13px] font-bold text-vert"
          >
            <LayoutDashboard className="size-4" strokeWidth={1.9} aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Espace bureau</span>
          </Link>
        )}
        <button
          type="button"
          onClick={onDeconnexion}
          aria-label="Se déconnecter"
          title="Se déconnecter"
          className="inline-flex size-10 items-center justify-center rounded-full border border-trait text-encre"
        >
          <LogOut className="size-[18px]" strokeWidth={1.9} aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}

/** Téléphone : barre de navigation fixée en bas de l'écran */
function BarreDuBas() {
  const chemin = usePathname()
  return (
    <nav
      aria-label="Mon espace"
      className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-trait bg-white px-1.5 pb-[max(14px,env(safe-area-inset-bottom))] pt-2 shadow-[0_-6px_20px_rgba(15,31,24,.06)] md:hidden"
    >
      {BARRE_BAS.map(({ court, href, icone: Icone }) => {
        const on = estActif(chemin, href)
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "flex min-h-12 min-w-[60px] flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold",
              on ? "text-vert" : "text-[#6B7A72]",
            )}
          >
            <Icone className="size-[22px]" strokeWidth={on ? 2.2 : 1.8} aria-hidden="true" />
            {court}
          </Link>
        )
      })}
    </nav>
  )
}

/* ------------------------------------------------------------------ coque */

/** Coque de toutes les pages /profil : garde d'accès, en-têtes, onglets et barre du bas */
export function CoqueMembre({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading, logout } = useAuth()
  const { codes } = usePermissions()
  const router = useRouter()

  useEffect(() => {
    if (isLoading) return
    if (!isAuthenticated) router.replace("/authentification/login")
    else if (user?.password_changed === false) router.replace("/authentification/change-password")
  }, [isAuthenticated, isLoading, router, user])

  if (isLoading || !isAuthenticated || !user || user.password_changed === false) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#F5F7F5]">
        <div className="size-12 animate-spin rounded-full border-b-2 border-vert" aria-label="Chargement" />
      </div>
    )
  }

  const espace: EspaceMembre = { user, estBureau: Boolean(user.is_admin) || codes.length > 0 }
  const deconnecter = () => void logout()

  return (
    <ContexteMembre.Provider value={espace}>
      <div className="min-h-screen bg-[#F5F7F5] font-sans text-encre">
        <EnteteLarge {...espace} onDeconnexion={deconnecter} />
        <EnteteTelephone estBureau={espace.estBureau} onDeconnexion={deconnecter} />
        <main className="mx-auto max-w-[1280px] px-5 pb-28 pt-6 sm:px-10 md:pb-16 md:pt-9">{children}</main>
        <BarreDuBas />
      </div>
    </ContexteMembre.Provider>
  )
}

/** Haut de chaque page de Mon espace */
export function TitreEspace({
  surtitre,
  titre,
  sousTitre,
  actions,
}: {
  surtitre?: ReactNode
  titre: ReactNode
  sousTitre?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 md:mb-7">
      <div className="flex min-w-0 flex-col gap-1.5">
        {surtitre && <span className="text-[13px] text-gris sm:text-sm">{surtitre}</span>}
        <h1 className="font-serif text-[30px] font-medium leading-[1.1] text-encre sm:text-[40px]">{titre}</h1>
        {sousTitre && <p className="max-w-[640px] text-[15px] text-gris">{sousTitre}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
