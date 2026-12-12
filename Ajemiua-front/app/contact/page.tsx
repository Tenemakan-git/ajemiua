import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { ContactHeroSection } from "@/components/sections/contact-hero-section"
import { ContactFormSection } from "@/components/sections/contact-form-section"
import { ContactInfoSection } from "@/components/sections/contact-info-section"
import { SocialLinksSection } from "@/components/sections/social-links-section"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Contact - AJEMIUA",
  description:
    "Contactez l'AJEMIUA pour rejoindre notre association, poser vos questions ou proposer des collaborations. Formulaire de contact et informations pratiques.",
  keywords: "contact AJEMIUA, rejoindre association, questions, collaboration, formulaire contact",
}

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <ContactHeroSection />
        <ContactFormSection />
        <ContactInfoSection />
        <SocialLinksSection />
      </main>
      <Footer />
    </div>
  )
}
