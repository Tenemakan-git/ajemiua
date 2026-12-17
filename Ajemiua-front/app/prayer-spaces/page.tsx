import type { Metadata } from "next"
import { Droplet, Info, ShieldCheck, Users, type LucideIcon } from "lucide-react"
import { Footer } from "@/components/layout/footer"
import { Header } from "@/components/layout/header"
import { HorairesDuJour } from "@/components/prieres/horaires-du-jour"
import { ListeEspaces } from "@/components/prieres/liste-espaces"
import { FilAriane, Surtitre, Titre } from "@/components/site/elements"

export const metadata: Metadata = {
  title: "Espaces de Prière - AJEMIUA",
  description:
    "Les horaires de prière du jour à Abidjan, la direction de la Qibla et les mosquées et salles de prière des campus de l'IUA.",
  keywords: "espaces de prière, mosquées, IUA, campus, horaires prières, salat, qibla, AJEMIUA",
}

const PRATIQUES: { Icone: LucideIcon; titre: string; points: string[] }[] = [
  {
    Icone: ShieldCheck,
    titre: "Règles de conduite",
    points: [
      "Garder le silence et la sérénité",
      "Retirer ses chaussures avant d’entrer",
      "Porter une tenue appropriée et modeste",
      "Mettre son téléphone en silencieux",
    ],
  },
  {
    Icone: Droplet,
    titre: "Préparation",
    points: [
      "Faire les ablutions dans les espaces dédiés",
      "Vérifier la direction de la Qibla",
      "Utiliser les tapis mis à disposition",
      "Arriver quelques minutes avant l’heure",
    ],
  },
  {
    Icone: Users,
    titre: "Fraternité",
    points: [
      "Saluer avec le salut islamique",
      "Laisser de la place aux autres fidèles",
      "Aider les nouveaux étudiants à s’orienter",
      "Prendre soin de la propreté des lieux",
    ],
  },
  {
    Icone: Info,
    titre: "Informations pratiques",
    points: [
      "Ouverts 24h/24 sauf indication contraire",
      "Corans et livres disponibles sur place",
      "Un souci ? Contactez l’AJEMIUA",
      "Signalez tout besoin d’entretien",
    ],
  },
]

export default function PrayerSpacesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-encre">
      <Header />
      <main className="flex-1">
        <section className="px-5 pb-9 pt-10 sm:px-10 sm:pt-14">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-end justify-between gap-6">
            <div className="flex flex-col gap-3">
              <FilAriane page="Espaces de prière" />
              <h1 className="font-serif text-[40px] font-medium leading-[1.05] text-vert sm:text-[52px]">Espaces de prière</h1>
              <p className="text-[17px] leading-[1.6] text-[#4A6357]">
                Les horaires du jour et les lieux de prière sur les campus de l’IUA.
              </p>
            </div>
            <p dir="rtl" lang="ar" className="font-arabic text-[22px] leading-normal text-bleu-fonce sm:text-[26px]">
              إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا
            </p>
          </div>
        </section>

        <HorairesDuJour />
        <ListeEspaces />

        <section className="px-5 py-20 sm:px-10 sm:py-[110px]">
          <div className="mx-auto flex max-w-[1280px] flex-col gap-11 rounded-[32px] bg-brume px-6 py-12 sm:px-14 sm:py-16">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="flex max-w-[620px] flex-col gap-3.5">
                <Surtitre>Bonnes pratiques</Surtitre>
                <Titre>Gardons nos espaces sereins.</Titre>
              </div>
              <p dir="rtl" lang="ar" className="font-arabic text-[26px] text-vert">
                ٱلطُّهُورُ شَطْرُ ٱلْإِيمَانِ
              </p>
            </div>
            <div className="flex flex-wrap gap-10">
              {PRATIQUES.map(({ Icone, titre, points }) => (
                <div key={titre} className="flex min-w-0 flex-[1_1_250px] flex-col gap-4">
                  <span className="flex size-[52px] items-center justify-center rounded-2xl border border-bordure bg-white text-vert">
                    <Icone className="size-6" strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <h3 className="font-serif text-[26px] font-medium">{titre}</h3>
                  <ul>
                    {points.map((p) => (
                      <li key={p} className="flex gap-3 border-t border-trait py-3 text-[15px] leading-normal text-texte">
                        <span aria-hidden="true" className="mt-[9px] size-1.5 flex-none rounded-full bg-bleu" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
