import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { ResourcesHeroSection } from "@/components/sections/resources-hero-section"
import { ResourcesCategoriesSection } from "@/components/sections/resources-categories-section"
import { ResourcesLibrarySection } from "@/components/sections/resources-library-section"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Ressources Islamiques - AJEMIUA",
  description:
    "Accédez à notre bibliothèque de ressources islamiques : articles, cours de Tajwid, Fiqh, Aqida, supports PDF et plus encore.",
  keywords: "ressources islamiques, Tajwid, Fiqh, Aqida, Coran, Hadith, cours islamiques, AJEMIUA",
}

export default function ResourcesPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <ResourcesHeroSection />
        <ResourcesCategoriesSection />
        <ResourcesLibrarySection />
      </main>
      <Footer />
    </div>
  )
}
