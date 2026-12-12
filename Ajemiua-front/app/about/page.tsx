import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { AboutHeroSection } from "@/components/sections/about-hero-section"
import { MissionSection } from "@/components/sections/mission-section"
import { HistorySection } from "@/components/sections/history-section"
import { ExecutiveBoardSection } from "@/components/sections/executive-board-section"
import { ValuesSection } from "@/components/sections/values-section"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "À propos - AJEMIUA",
  description:
    "Découvrez l'histoire, la mission, les valeurs et l'équipe dirigeante de l'Association des Jeunes Étudiants Musulmans de l'IUA.",
  keywords: "AJEMIUA, à propos, histoire, mission, valeurs islamiques, bureau exécutif, IUA",
}

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <AboutHeroSection />
        <MissionSection />
        <ValuesSection />
        <HistorySection />
        {/* <ExecutiveBoardSection /> */}
      </main>
      <Footer />
    </div>
  )
}
