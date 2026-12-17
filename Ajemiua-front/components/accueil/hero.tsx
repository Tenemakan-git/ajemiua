import Image from "next/image"
import Link from "next/link"
import { Header } from "@/components/layout/header"
import { BlocDate, LienBouton, MotifKhatam, Photo } from "@/components/site/elements"
import { debutEvenement, lienEvenement } from "@/lib/evenements"
import { LOGO, PHOTOS } from "@/lib/site"
import { cn } from "@/lib/utils"
import type { Evenement } from "@/types"

const VISAGES = [PHOTOS.membre1, PHOTOS.membre2, PHOTOS.membre3, PHOTOS.freresDuo]

function Chiffre({ valeur, libelle }: { valeur: string; libelle: string }) {
  return (
    <span className="flex flex-col gap-1">
      <span className="whitespace-nowrap font-serif text-[44px] leading-none">
        {valeur}
        <span className="text-bleu-clair">+</span>
      </span>
      <span className="text-sm text-menthe-fonce">{libelle}</span>
    </span>
  )
}

function Membres() {
  const cercle = "relative size-[38px] flex-none overflow-hidden rounded-full border-[3px] border-vert"
  return (
    <div className="flex items-center gap-4">
      <span aria-hidden="true" className="flex">
        {VISAGES.map((src, i) => (
          <span key={src} className={cn(cercle, i > 0 && "-ml-3")}>
            <Photo src={src} sizes="38px" className="object-[50%_22%]" />
          </span>
        ))}
        <span className={cn(cercle, "-ml-3 flex items-center justify-center")}>
          <Photo src={PHOTOS.repasFraternel} sizes="38px" className="scale-125 blur-[2.5px]" />
          <span className="absolute inset-0 bg-vert/55" />
          <span className="relative text-[11px] font-bold tracking-[-.02em]">+11k</span>
        </span>
      </span>
      <Chiffre valeur="11 000" libelle="membres actifs" />
    </div>
  )
}

function Sceau() {
  return (
    <div
      aria-hidden="true"
      className="absolute left-2 top-[34px] flex size-[110px] items-center justify-center rounded-full bg-white shadow-[0_18px_40px_rgba(0,0,0,.28)] sm:size-[136px]"
    >
      <svg viewBox="0 0 136 136" className="absolute inset-0 size-full">
        <defs>
          <path id="sceau" d="M68 68 m-52 0 a52 52 0 1 1 104 0 a52 52 0 1 1 -104 0" />
        </defs>
        <text className="fill-vert font-sans" fontSize="10.5" fontWeight="700" letterSpacing="3.1">
          <textPath href="#sceau">AJEMIUA · DEPUIS 2018 · IUA ABIDJAN ·</textPath>
        </text>
      </svg>
      <Image src={LOGO} alt="" width={64} height={64} className="relative size-[52px] rounded-full object-contain sm:size-16" />
    </div>
  )
}

export function Hero({ prochain }: { prochain?: Evenement }) {
  return (
    <section className="relative overflow-hidden bg-vert text-white">
      <Photo
        src={PHOTOS.amphiAssemblee}
        sizes="100vw"
        priority
        className="scale-[1.02] object-[center_30%] saturate-[.95]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(90deg,rgba(11,74,49,.96)_0%,rgba(11,74,49,.86)_38%,rgba(11,74,49,.5)_70%,rgba(11,74,49,.32)_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,74,49,.25)_0%,rgba(11,74,49,0)_30%,rgba(11,74,49,0)_62%,rgba(11,74,49,.92)_100%)]"
      />
      <MotifKhatam id="motif-hero" />

      <Header variant="transparent" />

      <div className="relative mx-auto flex max-w-[1280px] flex-wrap items-center gap-10 px-5 pb-[150px] pt-9 sm:gap-14 sm:px-10 sm:pb-[170px] sm:pt-16">
        <div className="flex min-w-0 flex-[1_1_min(100%,500px)] flex-col gap-[26px]">
          <p dir="rtl" lang="ar" className="self-start font-arabic text-[30px] leading-[1.4] text-bleu-clair">
            بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
          </p>
          <h1 className="font-serif text-[clamp(48px,6.4vw,92px)] font-medium leading-[.98] tracking-[-.025em]">
            Apprendre, prier et grandir <em className="text-bleu-clair">ensemble</em> à l’IUA.
          </h1>
          <p className="max-w-[31em] text-[17px] leading-[1.65] text-menthe sm:text-[19px]">
            L’Association des Jeunes Étudiants Musulmans de l’IUA œuvre pour l’entraide, l’apprentissage et les
            activités islamiques et estudiantines sur le campus.
          </p>
          <div className="flex flex-wrap gap-3.5">
            <LienBouton href="/about" variante="blanc" taille="lg">
              Découvrir l’association
            </LienBouton>
            <LienBouton href="/evenements" variante="contourClair" taille="lg">
              Nos événements
            </LienBouton>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-6 border-t border-white/15 pt-[18px]">
            <Membres />
            <Chiffre valeur="50" libelle="événements par an" />
            <Chiffre valeur="100" libelle="ressources" />
          </div>
        </div>

        <div className="relative h-[460px] min-w-0 max-w-[540px] flex-[1_1_100%] sm:h-[600px] sm:flex-[1_1_420px]">
          <div className="absolute right-0 top-0 h-full w-[82%] overflow-hidden rounded-[999px_999px_24px_24px] border-8 border-white/15 shadow-[0_40px_80px_rgba(0,0,0,.35)]">
            <Photo
              src={PHOTOS.diplomees}
              alt="Trois diplômées de l’AJEMIUA en toge à la cérémonie de l’IUA"
              sizes="(min-width: 640px) 443px, 82vw"
              priority
              className="object-[50%_30%]"
            />
            <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,74,49,0)_55%,rgba(11,74,49,.55)_100%)]" />
            <span className="absolute bottom-5 right-[22px] rounded-full bg-white/90 px-3 py-[7px] text-xs font-semibold text-vert">
              Promotion 2026 · IUA
            </span>
          </div>
          <Sceau />
          {prochain && (
            <Link
              href={lienEvenement(prochain)}
              className="absolute bottom-[70px] left-0 flex max-w-[280px] items-center gap-3 rounded-[18px] bg-white py-3 pl-3 pr-[18px] text-encre shadow-[0_20px_44px_rgba(0,0,0,.3)] transition-transform hover:-translate-y-0.5"
            >
              <BlocDate date={debutEvenement(prochain)} />
              <span className="flex min-w-0 flex-col gap-[3px]">
                <span className="text-xs font-bold uppercase tracking-[.06em] text-surtitre">Prochain événement</span>
                <span className="line-clamp-2 text-[15px] font-semibold leading-[1.3]">{prochain.titre}</span>
              </span>
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}
