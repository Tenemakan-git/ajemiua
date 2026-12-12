import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { PrayerSpacesHeroSection } from "@/components/sections/prayer-spaces-hero-section"
import { CampusSpacesSection } from "@/components/sections/campus-spaces-section"
import { PrayerTimesSection } from "@/components/sections/prayer-times-section"
import { PrayerGuidelinesSection } from "@/components/sections/prayer-guidelines-section"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Espaces de Prière - AJEMIUA",
  description:
    "Découvrez les mosquées et espaces de prière disponibles sur tous les campus de l'IUA. Horaires de prières et informations pratiques.",
  keywords: "espaces de prière, mosquées, IUA, campus, horaires prières, salat, AJEMIUA",
}

export default function PrayerSpacesPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <PrayerSpacesHeroSection />
        <PrayerTimesSection />
        <CampusSpacesSection />
        <PrayerGuidelinesSection />
      </main>
      <Footer />
    </div>
  )
}
