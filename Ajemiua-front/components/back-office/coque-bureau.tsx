"use client"

import { useEffect, useState, type ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  Archive,
  BookOpen,
  CalendarDays,
  Clock,
  Globe,
  History,
  House,
  Image as IconeImage,
  LogOut,
  Menu,
  MessageSquareQuote,
  Newspaper,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { PermissionsProvider, usePermissions } from "@/hooks/use-permissions"
import { useHoraires } from "@/hooks/use-horaires"
import { useMaintenant } from "@/hooks/use-maintenant"
import { formater, majuscule, dateHegirienne } from "@/lib/dates"
import { PRIERES, prochainePriere } from "@/lib/prayer/horaires"
import { LOGO } from "@/lib/site"
import { cn } from "@/lib/utils"
import { Avatar, Etiquette } from "./ui"

interface EntreeMenu {
  label: string
  href: string
  icone: LucideIcon
  /** l'entrée s'affiche si l'utilisateur a au moins un de ces codes (aucun = tout le bureau) */
  codes?: string[]
}

export const MENU_BUREAU: { groupe: string; entrees: EntreeMenu[] }[] = [
  { groupe: "Pilotage", entrees: [{ label: "Tableau de bord", href: "/dashboard", icone: House }] },
  {
    groupe: "Publier",
    entrees: [
      { label: "Actualités", href: "/dashboard/news", icone: Newspaper, codes: ["news:read"] },
      { label: "Événements", href: "/dashboard/events", icone: CalendarDays, codes: ["events:read"] },
      { label: "Galerie", href: "/dashboard/galerie", icone: IconeImage, codes: ["galerie:read"] },
      { label: "Ressources", href: "/dashboard/resources", icone: BookOpen, codes: ["resources:read"] },
      { label: "Rappels", href: "/dashboard/reminders", icone: MessageSquareQuote, codes: ["reminders:read"] },
    ],
  },
  {
    groupe: "Prière",
    entrees: [
      {
        label: "Horaires et espaces",
        href: "/dashboard/priere",
        icone: Clock,
        codes: ["prayer_times:read", "prayer_spaces:read"],
      },
    ],
  },
  { groupe: "Communauté", entrees: [{ label: "Membres", href: "/dashboard/members", icone: Users, codes: ["members:read"] }] },
  {
    groupe: "Réglages",
    entrees: [
      { label: "Archives", href: "/dashboard/archives", icone: Archive, codes: ["archives:read"] },
      { label: "Rôles et permissions", href: "/dashboard/roles", icone: ShieldCheck, codes: ["roles:read", "permissions:read"] },
      { label: "Journal d'activité", href: "/dashboard/journal", icone: History, codes: ["journal:read"] },
      { label: "Paramètres", href: "/dashboard/parametres", icone: Settings, codes: ["settings:read"] },
    ],
  },
]

function estActif(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)
}

function nomRole(roles: unknown): string {
  const premier = Array.isArray(roles) ? roles.find((r) => typeof r === "object" && r && "type" in r) : null
  const type = premier ? String((premier as { type: string }).type) : "bureau"
  return majuscule(type)
}

/* ------------------------------------------------------------------ menu latéral */

function MenuLateral({ onNaviguer }: { onNaviguer?: () => void }) {
  const pathname = usePathname()
  const { user, logout } = useAuth()
  const { can } = usePermissions()
  const nom = user ? `${user.prenom} ${user.nom}` : ""

  return (
    <nav aria-label="Menu du bureau" className="flex h-full flex-col gap-4 overflow-y-auto bg-vert-nuit px-4 py-5 text-white [scrollbar-color:rgba(255,255,255,.25)_transparent] [scrollbar-width:thin]">
      <Link href="/dashboard" onClick={onNaviguer} className="flex items-center gap-3 px-1.5 py-1">
        <Image src={LOGO} alt="Logo AJEMIUA" width={44} height={44} className="size-11 rounded-full bg-white object-contain" />
        <span className="flex flex-col gap-0.5">
          <span className="font-serif text-[21px] leading-none">AJEMIUA</span>
          <span className="text-xs font-semibold uppercase tracking-[.06em] text-menthe-fonce">Espace bureau</span>
        </span>
      </Link>

      {MENU_BUREAU.map(({ groupe, entrees }) => {
        const visibles = entrees.filter((e) => !e.codes || e.codes.some(can))
        if (!visibles.length) return null
        return (
          <div key={groupe} className="flex flex-col gap-0.5">
            <span className="px-3.5 pb-1.5 text-[11px] font-bold uppercase tracking-[.12em] text-[#8FB3A1]">{groupe}</span>
            {visibles.map(({ label, href, icone: Icone }) => {
              const on = estActif(pathname, href)
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={onNaviguer}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex min-h-[42px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors",
                    on ? "bg-white font-bold text-vert" : "text-menthe hover:bg-white/[.07] hover:text-white",
                  )}
                >
                  <Icone className="size-[19px] flex-none" strokeWidth={1.9} aria-hidden="true" />
                  {label}
                </Link>
              )
            })}
          </div>
        )
      })}

      <div className="mt-auto flex flex-col gap-1">
        <Link
          href="/profil"
          onClick={onNaviguer}
          className="flex min-h-[42px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium text-menthe hover:bg-white/[.07] hover:text-white"
        >
          <UserRound className="size-[19px]" strokeWidth={1.9} aria-hidden="true" />
          Mon espace membre
        </Link>
        <Link
          href="/"
          onClick={onNaviguer}
          className="flex min-h-[42px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium text-menthe hover:bg-white/[.07] hover:text-white"
        >
          <Globe className="size-[19px]" strokeWidth={1.9} aria-hidden="true" />
          Voir le site public
        </Link>
        {user && (
          <div className="mt-2 flex items-center gap-3 rounded-2xl bg-white/[.07] p-3">
            <Avatar nom={nom} photo={user.photo} taille={40} />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-sm font-bold">{nom}</span>
              <span className="truncate text-xs text-menthe-fonce">
                {nomRole(user.roles)} · {user.matricule}
              </span>
            </span>
            <button
              type="button"
              onClick={() => logout()}
              aria-label="Se déconnecter"
              title="Se déconnecter"
              className="ml-auto inline-flex size-10 flex-none items-center justify-center rounded-[10px] text-menthe hover:bg-white/10 hover:text-white"
            >
              <LogOut className="size-[18px]" strokeWidth={1.9} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </nav>
  )
}

/* ------------------------------------------------------------------ prochaine prière */

function ProchainePriere() {
  const horaires = useHoraires()
  const maintenant = useMaintenant()
  const prochaine = maintenant ? prochainePriere(horaires, maintenant) : null
  if (!prochaine) return null
  const priere = PRIERES[prochaine.index]
  return (
    <Etiquette ton="bleu" className="py-1.5 text-[13px]">
      <Clock className="size-3.5" strokeWidth={2} aria-hidden="true" />
      Prochaine prière : {priere.nom} · {horaires[priere.cle]}
    </Etiquette>
  )
}

/* ------------------------------------------------------------------ garde d'accès */

function Chargement() {
  return (
    <div className="flex h-screen items-center justify-center bg-[#F4F7F5]">
      <div className="size-12 animate-spin rounded-full border-b-2 border-vert" aria-label="Chargement" />
    </div>
  )
}

function CoqueProtegee({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading } = useAuth()
  const permissions = usePermissions()
  const router = useRouter()
  const pathname = usePathname()
  const [menuOuvert, setMenuOuvert] = useState(false)

  const sansDroits = !!user && !user.is_admin && !permissions.isLoading && permissions.codes.length === 0

  useEffect(() => {
    if (isLoading) return
    if (!isAuthenticated) router.push("/authentification/login")
    else if (user?.password_changed === false) router.push("/authentification/change-password")
    else if (sansDroits) router.push("/profil")
  }, [isAuthenticated, isLoading, router, sansDroits, user])

  useEffect(() => setMenuOuvert(false), [pathname])

  if (isLoading || (isAuthenticated && user && !user.is_admin && permissions.isLoading)) return <Chargement />
  if (!isAuthenticated || user?.password_changed === false || sansDroits) return null

  return (
    <div className="min-h-screen bg-[#F4F7F5] font-sans text-encre lg:flex">
      {/* ordinateur : menu fixe, à la hauteur de l'écran */}
      <aside className="sticky top-0 hidden h-screen w-[264px] flex-none lg:block">
        <MenuLateral />
      </aside>

      {/* téléphone et tablette : barre en haut + panneau */}
      <div className="sticky top-0 z-30 flex items-center gap-3 bg-vert-nuit px-4 py-2.5 text-white lg:hidden">
        <button
          type="button"
          onClick={() => setMenuOuvert(true)}
          aria-label="Ouvrir le menu"
          aria-expanded={menuOuvert}
          aria-controls="menu-bureau"
          className="inline-flex size-11 items-center justify-center rounded-xl bg-white/10"
        >
          <Menu className="size-[22px]" strokeWidth={1.9} aria-hidden="true" />
        </button>
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <Image src={LOGO} alt="" width={34} height={34} className="size-[34px] rounded-full bg-white object-contain" />
          <span className="font-serif text-lg leading-none">AJEMIUA</span>
        </Link>
        <span className="ml-auto text-xs font-semibold uppercase tracking-[.06em] text-menthe-fonce">Espace bureau</span>
      </div>
      {menuOuvert && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={() => setMenuOuvert(false)}
            className="absolute inset-0 bg-[#08301F]/55"
          />
          <div id="menu-bureau" className="absolute inset-y-0 left-0 w-[min(86vw,320px)] shadow-2xl">
            <MenuLateral onNaviguer={() => setMenuOuvert(false)} />
            <button
              type="button"
              onClick={() => setMenuOuvert(false)}
              aria-label="Fermer le menu"
              className="absolute right-3 top-4 inline-flex size-10 items-center justify-center rounded-xl bg-white/10 text-white"
            >
              <X className="size-5" strokeWidth={1.9} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1">{children}</main>
    </div>
  )
}

/** Coque de toutes les pages /dashboard : garde d'accès, menu, permissions partagées */
export function CoqueBureau({ children }: { children: ReactNode }) {
  return (
    <PermissionsProvider>
      <CoqueProtegee>{children}</CoqueProtegee>
    </PermissionsProvider>
  )
}

/* ------------------------------------------------------------------ en-tête de page */

/** Haut de chaque écran du bureau : surtitre, titre, sous-titre, actions, puis le contenu */
export function PageBureau({
  surtitre,
  titre,
  sousTitre,
  actions,
  children,
}: {
  surtitre?: ReactNode
  titre: ReactNode
  sousTitre?: ReactNode
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-6 px-5 pb-14 pt-6 sm:px-10 sm:pt-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          {surtitre && <span className="text-[13px] font-semibold text-gris">{surtitre}</span>}
          <h1 className="font-serif text-[32px] font-medium leading-[1.05] text-encre sm:text-[40px]">{titre}</h1>
          {sousTitre && <p className="max-w-[680px] text-[15px] leading-normal text-gris">{sousTitre}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="hidden xl:inline-flex">
            <ProchainePriere />
          </span>
          {actions}
        </div>
      </header>
      {children}
    </div>
  )
}

/** « Jeudi 17 décembre 2026 · 26 Jumada al-Akhirah 1448 » */
export function DateDuJour() {
  const maintenant = useMaintenant(60_000)
  if (!maintenant) return null
  return (
    <>
      {majuscule(formater(maintenant, { weekday: "long", day: "numeric", month: "long", year: "numeric" }))} ·{" "}
      {dateHegirienne(maintenant)}
    </>
  )
}
