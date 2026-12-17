"use client"

import Image from "next/image"
import { Bell, BookOpen, Calendar, Clock, Download, House, type LucideIcon } from "lucide-react"
import { AndroidInstallSheet } from "@/components/pwa/android-install-sheet"
import { Bouton, CONTENEUR, Photo, Surtitre } from "@/components/site/elements"
import { useHoraires } from "@/hooks/use-horaires"
import { useInstallation } from "@/hooks/use-installation"
import { useMaintenant } from "@/hooks/use-maintenant"
import { heure } from "@/lib/dates"
import { dureeLisible, PRIERES, prochainePriere } from "@/lib/prayer/horaires"
import { LOGO, PHOTOS } from "@/lib/site"
import { cn } from "@/lib/utils"

const ATOUTS: { Icone: LucideIcon; nom: string; texte: string }[] = [
  { Icone: Bell, nom: "Appel à la prière", texte: "L’adhan aux horaires d’Abidjan, quand l’application est ouverte." },
  { Icone: BookOpen, nom: "Rappel du jour", texte: "Un verset ou un hadith chaque jour." },
  { Icone: Calendar, nom: "Événements", texte: "Inscription en un geste aux conférences et aux cours." },
  { Icone: Download, nom: "Bibliothèque", texte: "Les livres et supports PDF, à télécharger." },
]

const ONGLETS: { Icone: LucideIcon; nom: string }[] = [
  { Icone: House, nom: "Accueil" },
  { Icone: Clock, nom: "Prières" },
  { Icone: Calendar, nom: "Agenda" },
  { Icone: BookOpen, nom: "Ressources" },
]

/** L'application sur un téléphone, avec les horaires du jour */
function Telephone() {
  const horaires = useHoraires()
  const maintenant = useMaintenant()
  const prochaine = maintenant ? prochainePriere(horaires, maintenant) : null
  const priere = PRIERES[prochaine?.index ?? 2]
  const bouton = "absolute w-[3px] rounded-[2px] bg-[#2B3430]"
  const bulle =
    "absolute z-[3] hidden max-w-[240px] sm:flex items-center gap-3 rounded-[18px] border border-trait bg-white/95 py-3 pl-3 pr-4 shadow-[0_20px_44px_rgba(11,74,49,.16)]"

  return (
    <div
      aria-hidden="true"
      className="relative flex h-[660px] min-w-0 flex-[1_1_min(100%,440px)] items-center justify-center sm:h-[700px]"
    >
      <span className="absolute size-[520px] rounded-full bg-[radial-gradient(circle,#E3F4FC_0%,rgba(227,244,252,0)_70%)]" />
      <svg viewBox="0 0 100 100" className="absolute size-[560px] flex-none opacity-70">
        <g fill="none" stroke="#DCE5DF" strokeWidth=".4">
          <rect x="22" y="22" width="56" height="56" />
          <rect x="22" y="22" width="56" height="56" transform="rotate(45 50 50)" />
        </g>
      </svg>

      <div className="relative h-[620px] w-[300px] flex-none -rotate-[4deg] rounded-[52px] bg-[#0E1512] p-3 shadow-[0_0_0_2px_#2B3430,0_50px_100px_rgba(11,74,49,.28),0_20px_40px_rgba(0,0,0,.18)]">
        <span className={cn(bouton, "-right-[3px] top-[140px] h-[70px]")} />
        <span className={cn(bouton, "-left-[3px] top-[120px] h-10")} />
        <div className="relative flex size-full flex-col overflow-hidden rounded-[41px] bg-brume">
          <span className="absolute left-1/2 top-2.5 z-[2] h-[26px] w-[92px] -translate-x-1/2 rounded-[20px] bg-[#0E1512]" />
          <div className="flex flex-col gap-3.5 bg-vert px-[18px] pb-[18px] pt-3.5 text-white">
            <div className="flex justify-between px-1.5 text-[11px] font-bold">
              <span>{maintenant ? heure(maintenant) : "09:41"}</span>
              <span>5G</span>
            </div>
            <div className="mt-2 flex items-center gap-2.5">
              <Image src={LOGO} alt="" width={34} height={34} className="size-[34px] rounded-full bg-white object-contain" />
              <div className="flex flex-col leading-tight">
                <span className="text-[11px] text-menthe-fonce">As-salamu alaykum</span>
                <span className="text-[15px] font-bold">AJEMIUA</span>
              </div>
            </div>
            <div className="flex flex-col gap-1 rounded-[18px] border border-white/15 bg-white/10 p-3.5">
              <span className="text-[10px] font-bold uppercase tracking-[.12em] text-bleu-clair">Prochaine prière</span>
              <div className="flex items-baseline justify-between">
                <span className="font-serif text-[32px] leading-none">{priere.nom}</span>
                <span className="text-[22px] font-bold">{horaires[priere.cle]}</span>
              </div>
              <span className="text-[11px] text-menthe">
                {prochaine && `dans ${dureeLisible(prochaine.minutes)} · `}
                {horaires.ville}
              </span>
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-3 overflow-hidden p-3.5">
            <div className="flex flex-col gap-0.5 rounded-2xl bg-white p-2 text-[11px]">
              {PRIERES.slice(0, 4).map((p) => (
                <div
                  key={p.cle}
                  className={cn(
                    "flex justify-between rounded-[10px] px-2.5 py-[7px]",
                    p === priere ? "bg-bleu-fonce font-bold text-white" : "text-texte",
                  )}
                >
                  <span>{p.nom}</span>
                  <span>{horaires[p.cle]}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-1.5 rounded-2xl border-l-[3px] border-or bg-white px-3.5 py-3">
              <span className="text-[10px] font-bold uppercase tracking-[.12em] text-surtitre">Rappel du jour</span>
              <span dir="rtl" lang="ar" className="font-arabic text-xl leading-[1.3] text-vert">
                وَقُل رَّبِّ زِدْنِي عِلْمًا
              </span>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl bg-white p-2">
              <span className="relative size-[54px] flex-none overflow-hidden rounded-xl">
                <Photo src={PHOTOS.afficheConference} sizes="54px" />
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[10px] font-bold text-surtitre">CONFÉRENCE</span>
                <span className="text-xs font-bold leading-[1.3]">Leadership et intelligence émotionnelle</span>
              </div>
            </div>
          </div>

          <div className="flex justify-around border-t border-trait bg-white px-2 pb-[22px] pt-2.5 text-[9px] font-semibold text-[#8A988F]">
            {ONGLETS.map(({ Icone, nom }, i) => (
              <span key={nom} className={cn("flex flex-col items-center gap-[3px]", i === 0 && "text-vert")}>
                <Icone className="size-[18px]" />
                {nom}
              </span>
            ))}
          </div>
          <span className="absolute bottom-[7px] left-1/2 h-1 w-[100px] -translate-x-1/2 rounded bg-encre" />
        </div>
      </div>

      <div className={cn(bulle, "-left-1 top-[100px] sm:left-0 sm:top-[120px]")}>
        <Image src={LOGO} alt="" width={38} height={38} className="size-[38px] flex-none rounded-[10px] border border-trait object-contain" />
        <span className="flex flex-col gap-0.5">
          <span className="text-[13px] font-bold">C’est l’heure de {priere.nom}</span>
          <span className="text-xs text-gris">
            {horaires[priere.cle]} · {horaires.ville}
          </span>
        </span>
      </div>
      <div className={cn(bulle, "-right-1 bottom-[110px] sm:bottom-[150px] sm:right-0")}>
        <span className="flex size-[38px] flex-none items-center justify-center rounded-[10px] bg-bleu-fonce text-white">
          <Calendar className="size-[18px]" />
        </span>
        <span className="flex flex-col gap-0.5">
          <span className="text-[13px] font-bold">Inscription confirmée</span>
          <span className="text-xs text-gris">Conférence AJEMIUA</span>
        </span>
      </div>
    </div>
  )
}

export function Application() {
  const { installer, aideAndroid, fermerAide } = useInstallation()
  return (
    <section className="relative overflow-hidden">
      <div className={cn(CONTENEUR, "flex flex-wrap items-center gap-12 py-20 sm:gap-[72px] sm:py-[120px]")}>
        <div className="flex min-w-0 flex-[1_1_min(100%,460px)] flex-col gap-6">
          <Surtitre>L’application AJEMIUA</Surtitre>
          <h2 className="font-serif text-[clamp(38px,4.2vw,60px)] font-medium leading-[1.04]">
            L’AJEMIUA dans <em className="text-bleu-fonce">votre poche.</em>
          </h2>
          <p className="max-w-[30em] text-lg leading-[1.7] text-texte">
            Les horaires de prière, le rappel du jour et tous les événements de l’association, sur votre téléphone.
            Gratuite, légère, sans passer par un store.
          </p>
          <ul className="my-1.5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-x-7 gap-y-[22px]">
            {ATOUTS.map(({ Icone, nom, texte }) => (
              <li key={nom} className="flex items-start gap-3.5">
                <span className="flex size-11 flex-none items-center justify-center rounded-[14px] bg-bleu-pale text-[#0A6FA3]">
                  <Icone className="size-5" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-base font-bold">{nom}</span>
                  <span className="text-sm leading-[1.55] text-gris">{texte}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3.5 border-t border-trait pt-[22px]">
            <Bouton taille="lg" className="shadow-[0_14px_30px_rgba(11,74,49,.25)]" onClick={() => void installer()}>
              <Download className="size-5" aria-hidden="true" />
              Installer l’application
            </Bouton>
            <span className="text-[13px] text-discret">Fonctionne sur tous les téléphones et ordinateurs</span>
          </div>
        </div>
        <Telephone />
      </div>
      <AndroidInstallSheet open={aideAndroid} onClose={fermerAide} />
    </section>
  )
}
