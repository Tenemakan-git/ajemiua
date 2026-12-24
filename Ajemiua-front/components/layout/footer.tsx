"use client"

import type { ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { Facebook, Mail } from "lucide-react"
import { useContact } from "@/hooks/use-contact"
import { useHoraires } from "@/hooks/use-horaires"
import { useMaintenant } from "@/hooks/use-maintenant"
import { PRIERES, prochainePriere } from "@/lib/prayer/horaires"
import { LOGO } from "@/lib/site"
import { cn } from "@/lib/utils"

const LIENS = [
  { nom: "À propos", href: "/about" },
  { nom: "Événements", href: "/evenements" },
  { nom: "Actualités", href: "/actualites" },
  { nom: "Galerie", href: "/galerie" },
  { nom: "Ressources", href: "/resources" },
  { nom: "Vie étudiante", href: "/student-life" },
  { nom: "Espaces de prière", href: "/prayer-spaces" },
]

export function TikTok({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className={className}>
      <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" />
      <path d="M14 3c.5 2.8 2.5 4.6 5 4.8" />
    </svg>
  )
}

function TitreColonne({ children }: { children: ReactNode }) {
  return <h2 className="mb-1 text-[13px] font-bold uppercase tracking-[.14em] text-bleu-clair">{children}</h2>
}

export function Footer() {
  const contact = useContact()
  const reseaux = [
    { nom: "Facebook", href: contact.facebook, Icone: Facebook },
    { nom: "TikTok", href: contact.tiktok, Icone: TikTok },
    { nom: "E-mail", href: `mailto:${contact.email}`, Icone: Mail },
  ]
  const horaires = useHoraires()
  const maintenant = useMaintenant()
  const prochaine = maintenant ? prochainePriere(horaires, maintenant) : null

  return (
    <footer className="overflow-hidden bg-vert-nuit text-menthe">
      <div className="mx-auto grid max-w-[1280px] gap-10 px-5 pb-10 pt-16 sm:grid-cols-2 sm:px-10 sm:pt-20 lg:grid-cols-4">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <Image src={LOGO} alt="" width={56} height={56} className="size-14 rounded-full bg-white object-contain" />
            <span className="text-xl font-bold tracking-[.08em] text-white">{contact.sigle}</span>
          </div>
          <p className="text-[15px] leading-relaxed">
            {contact.nomComplet}
          </p>
          <div className="flex gap-2.5">
            {reseaux.map(({ nom, href, Icone }) => (
              <a
                key={nom}
                href={href}
                aria-label={nom}
                {...(href.startsWith("http") && { target: "_blank", rel: "noreferrer" })}
                className="flex size-11 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:bg-white/10"
              >
                <Icone className="size-[18px]" />
              </a>
            ))}
          </div>
        </div>

        <nav aria-label="Pied de page" className="flex flex-col items-start gap-3 text-[15px]">
          <TitreColonne>Navigation</TitreColonne>
          {LIENS.map(({ nom, href }) => (
            <Link key={href} href={href} className="text-[#E3EFE8] hover:text-bleu-clair">
              {nom}
            </Link>
          ))}
        </nav>

        <div className="flex flex-col items-start gap-3 text-[15px] leading-normal">
          <TitreColonne>Contact</TitreColonne>
          <span>{contact.adresse ?? "Institut Universitaire d’Abidjan"}</span>
          <a href={`mailto:${contact.email}`} className="text-[#E3EFE8] hover:text-bleu-clair">
            {contact.email}
          </a>
          <a href={contact.telephone.lien} className="hover:text-bleu-clair">
            {contact.telephone.affiche}
          </a>
          <a href={contact.telephoneSecondaire.lien} className="hover:text-bleu-clair">
            {contact.telephoneSecondaire.affiche}
          </a>
        </div>

        <div className="flex flex-col gap-3 text-[15px]">
          <TitreColonne>Horaires du jour</TitreColonne>
          {PRIERES.map(({ cle, nom }, i) => (
            <span
              key={cle}
              className={cn("flex justify-between", prochaine?.index === i && "font-bold text-bleu-clair")}
            >
              <span>{nom}</span>
              <span className="tabular-nums">{horaires[cle]}</span>
            </span>
          ))}
        </div>
      </div>

      <div
        aria-hidden="true"
        className="mt-6 whitespace-nowrap text-center font-serif text-[clamp(64px,17vw,250px)] leading-[.9] tracking-[.02em] text-[#0E4430]"
      >
        AJEMIUA
      </div>
      <div className="mx-auto flex max-w-[1280px] flex-wrap justify-between gap-2 border-t border-white/10 px-5 pb-8 pt-5 text-sm sm:px-10">
        <span>© {new Date().getFullYear()} AJEMIUA. Tous droits réservés.</span>
        <span>Institut Universitaire d’Abidjan · Côte d’Ivoire</span>
      </div>
    </footer>
  )
}
