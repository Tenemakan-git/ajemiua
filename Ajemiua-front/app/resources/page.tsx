import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { Footer } from "@/components/layout/footer"
import { Header } from "@/components/layout/header"
import { Bibliotheque } from "@/components/ressources/bibliotheque"

export const metadata: Metadata = {
  title: "Ressources Islamiques - AJEMIUA",
  description:
    "La bibliothèque de l'AJEMIUA : livres et fiches de révision en PDF sur le Coran, le Tajwid, le Fiqh, l'Aqida et le Hadith, à télécharger gratuitement.",
  keywords: "ressources islamiques, PDF, Tajwid, Fiqh, Aqida, Coran, Hadith, bibliothèque, AJEMIUA",
}

export default function ResourcesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-encre">
      <Header />
      <main className="flex-1">
        <Suspense fallback={<div className="min-h-[60vh]" />}>
          <Bibliotheque />
        </Suspense>

        <section className="px-5 pb-20 pt-12 sm:px-10 sm:pb-[110px]">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-7 rounded-[28px] bg-[#F4EBDA] px-6 py-9 sm:px-12 sm:py-10">
            <div className="flex flex-[1_1_min(100%,520px)] flex-wrap items-center gap-6">
              <span lang="ar" dir="rtl" className="font-arabic text-[54px] leading-none text-or">
                العلم نور
              </span>
              <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-2">
                <h2 className="font-serif text-[28px] font-medium leading-[1.1] text-[#5A3F12] sm:text-[32px]">
                  Le savoir est une lumière
                </h2>
                <p className="text-base leading-[1.6] text-[#7A5A22]">
                  Un livre ou une fiche utile en PDF ? Propose-le, le bureau le vérifie avant de l’ajouter.
                </p>
              </div>
            </div>
            <Link
              href="/contact"
              className="inline-flex min-h-14 items-center rounded-full bg-[#5A3F12] px-[30px] font-bold text-white transition-colors hover:bg-[#46310e]"
            >
              Proposer une ressource
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
