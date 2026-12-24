import type { Metadata } from "next"
import { ContenuContact } from "@/components/contact/contenu"

export const metadata: Metadata = {
  title: "Contact - AJEMIUA",
  description:
    "Contactez l'AJEMIUA pour rejoindre notre association, poser vos questions ou proposer des collaborations : WhatsApp, téléphone, e-mail ou sur le campus.",
  keywords: "contact AJEMIUA, rejoindre association, questions, collaboration, formulaire contact",
}

export default function ContactPage() {
  return <ContenuContact />
}
