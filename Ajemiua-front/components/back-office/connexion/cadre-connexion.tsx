import type { ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { LOGO, PHOTOS } from "@/lib/site"

/** Écran en deux moitiés de la connexion et de « Devenir membre » : photo et verset, puis le formulaire */
export function CadreConnexion({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-wrap bg-white font-sans text-encre">
      {/* Photo et verset : sous le formulaire sur téléphone */}
      <div className="relative flex min-h-[260px] flex-[1_1_520px] items-end overflow-hidden bg-vert text-white max-lg:order-last lg:min-h-screen">
        <Image src={PHOTOS.repasFraternel} alt="" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover object-[50%_30%]" />
        <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,48,31,.35)_0%,rgba(8,48,31,.92)_100%)]" />
        <figure className="relative flex max-w-[640px] flex-col gap-4 p-6 sm:p-12">
          <span dir="rtl" lang="ar" className="font-arabic text-[28px] leading-[1.6] text-bleu-clair sm:text-[34px]">
            وَقُل رَّبِّ زِدْنِي عِلْمًا
          </span>
          <blockquote className="font-serif text-[22px] leading-[1.3] sm:text-[27px]">
            « Et dis : Seigneur, accrois mes connaissances. »
          </blockquote>
          <figcaption className="text-[13px] font-bold uppercase tracking-[.12em] text-menthe-fonce">Coran 20:114</figcaption>
        </figure>
      </div>
      <div className="flex min-w-0 flex-[1_1_min(100%,460px)] items-center justify-center px-5 py-10 sm:px-8 sm:py-12">{children}</div>
    </div>
  )
}

export function LogoConnexion() {
  return (
    <Link href="/" className="flex items-center gap-3 self-start text-encre">
      <Image src={LOGO} alt="" width={52} height={52} className="size-[52px] object-contain" />
      <span className="font-serif text-2xl">AJEMIUA</span>
      <span className="sr-only">: retour au site</span>
    </Link>
  )
}
