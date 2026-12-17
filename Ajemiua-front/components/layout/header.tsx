"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, User } from "lucide-react"
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { useAuth } from "@/contexts/AuthContext"
import { LOGO, NAVIGATION } from "@/lib/site"
import { cn } from "@/lib/utils"

/**
 * Barre de menu. `transparent` : posée sur un héros vert ou une photo.
 * Par défaut : barre verte pleine, pour les pages sans héros.
 */
export function Header({ variant = "default" }: { variant?: "default" | "transparent" }) {
  const [ouvert, setOuvert] = useState(false)
  const chemin = usePathname()
  const { user, isAuthenticated } = useAuth()

  const lienMembre = !isAuthenticated ? "/authentification/login" : user?.is_admin ? "/dashboard" : "/profil"
  const libelleMembre = isAuthenticated ? "Mon espace" : "Espace membre"
  const estActif = (href: string) => (href === "/" ? chemin === "/" : chemin.startsWith(href))

  return (
    <header className={cn("relative z-10 border-b border-white/10 text-white", variant === "default" && "bg-vert")}>
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-5 px-5 py-3 sm:px-10 sm:py-4">
        <Link href="/" className="flex items-center gap-3.5">
          <Image
            src={LOGO}
            alt=""
            width={56}
            height={56}
            priority
            className="size-12 rounded-full bg-white object-contain sm:size-14"
          />
          <span className="flex flex-col leading-tight">
            <span className="text-xl font-bold tracking-[.08em]">AJEMIUA</span>
            <span className="hidden text-[13px] text-menthe-fonce sm:block">Étudiants musulmans de l’IUA</span>
          </span>
        </Link>

        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-0.5 text-sm font-medium min-[1301px]:flex"
        >
          {NAVIGATION.map(({ nom, href }) => (
            <Link
              key={href}
              href={href}
              aria-current={estActif(href) ? "page" : undefined}
              className={cn(
                "rounded-full py-2.5 transition-colors",
                estActif(href)
                  ? "bg-white px-4 font-semibold text-vert"
                  : "px-2.5 text-[#E3EFE8] hover:bg-white/10 hover:text-white",
              )}
            >
              {nom}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href={lienMembre}
            aria-label={libelleMembre}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-3.5 text-sm font-bold text-vert transition-colors hover:bg-bleu-pale sm:px-5"
          >
            <User className="size-[18px]" aria-hidden="true" />
            <span className="hidden sm:inline">{libelleMembre}</span>
          </Link>

          <Sheet open={ouvert} onOpenChange={setOuvert}>
            <SheetTrigger
              aria-label="Ouvrir le menu"
              className="inline-flex size-12 items-center justify-center rounded-[14px] border border-white/30 bg-white/10 min-[1301px]:hidden"
            >
              <Menu className="size-[22px]" aria-hidden="true" />
            </SheetTrigger>
            <SheetContent className="w-[86vw] gap-0 overflow-y-auto border-0 bg-vert p-6 text-white [&>button]:right-5 [&>button]:top-5 [&>button]:p-2 [&>button_svg]:size-6">
              <SheetTitle className="pb-6 pt-1 text-xl font-bold tracking-[.08em] text-white">AJEMIUA</SheetTitle>
              <SheetDescription className="sr-only">Menu du site</SheetDescription>
              <nav aria-label="Menu mobile" className="flex flex-col gap-1">
                {NAVIGATION.map(({ nom, href }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setOuvert(false)}
                    aria-current={estActif(href) ? "page" : undefined}
                    className={cn(
                      "flex min-h-[52px] items-center rounded-2xl px-4 text-[17px] font-medium",
                      estActif(href) ? "bg-white font-semibold text-vert" : "text-[#E3EFE8] hover:bg-white/10",
                    )}
                  >
                    {nom}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
