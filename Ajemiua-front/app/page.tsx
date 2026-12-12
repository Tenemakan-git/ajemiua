import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { HeroSection } from "@/components/sections/hero-section"
import { NewsSection } from "@/components/sections/news-section"
import { IslamicReminderSection } from "@/components/sections/islamic-reminder-section"
import { QuickLinksSection } from "@/components/sections/quick-links-section"
import { StatsSection } from "@/components/sections/stats-section"
import { InstallPromptBanner } from "@/components/pwa/install-prompt-banner"

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <HeroSection />
        <IslamicReminderSection />
        <NewsSection />
        <StatsSection />
        <QuickLinksSection />
      </main>
      <InstallPromptBanner />
      <Footer />
    </div>
  )
}
