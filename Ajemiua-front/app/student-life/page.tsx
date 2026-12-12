import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { StudentLifeHeroSection } from "@/components/sections/student-life-hero-section"
import { AcademicSupportSection } from "@/components/sections/academic-support-section"
import { StudyGroupsSection } from "@/components/sections/study-groups-section"
import { MentorshipSection } from "@/components/sections/mentorship-section"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Vie Étudiante - AJEMIUA",
  description:
    "Découvrez nos programmes de soutien scolaire, groupes d'étude, mentorat et activités académiques pour enrichir votre parcours étudiant.",
  keywords: "vie étudiante, soutien scolaire, mentorat, groupes d'étude, AJEMIUA, IUA",
}

export default function StudentLifePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <StudentLifeHeroSection />
        <AcademicSupportSection />
        <StudyGroupsSection />
        <MentorshipSection />
      </main>
      <Footer />
    </div>
  )
}
