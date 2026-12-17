"use client"

import { useMemo } from "react"
import { Application } from "@/components/accueil/application"
import { Bibliotheque } from "@/components/accueil/bibliotheque"
import { Hero } from "@/components/accueil/hero"
import { MotDuPresident, QuiSommesNous } from "@/components/accueil/presentation"
import { RappelDuJour } from "@/components/accueil/rappel-du-jour"
import { Actualites, Agenda, ApercuGalerie } from "@/components/accueil/vie-association"
import { Footer } from "@/components/layout/footer"
import { InstallPromptBanner } from "@/components/pwa/install-prompt-banner"
import { JourEnPrieres } from "@/components/site/jour-en-prieres"
import { Rejoindre } from "@/components/site/rejoindre"
import { useDonnees } from "@/hooks/use-donnees"
import { DataService } from "@/lib/api/data"
import { chargerEvenements, estPasse, parDate } from "@/lib/evenements"
import { ACTUALITES_EXEMPLE, EVENEMENTS_EXEMPLE, GALERIE_EXEMPLE, RESSOURCES_EXEMPLE } from "@/lib/exemples"
import { chargerRessources } from "@/lib/ressources"

const chargerActualites = async () => {
  const toutes = await DataService.getActualites()
  return toutes.filter((a) => !a.archived).sort((a, b) => b.date.localeCompare(a.date))
}
const chargerGalerie = () => DataService.getGalerieMedia()

export default function HomePage() {
  const evenements = useDonnees(chargerEvenements, EVENEMENTS_EXEMPLE)
  const actualites = useDonnees(chargerActualites, ACTUALITES_EXEMPLE)
  const galerie = useDonnees(chargerGalerie, GALERIE_EXEMPLE)
  const ressources = useDonnees(chargerRessources, RESSOURCES_EXEMPLE)

  const aVenir = useMemo(
    () => evenements.donnees.filter((e) => !estPasse(e)).sort(parDate),
    [evenements.donnees],
  )

  return (
    <div className="flex min-h-screen flex-col bg-white text-encre">
      <main className="flex-1">
        <Hero prochain={aVenir[0]} />
        <div className="relative px-5 sm:px-10">
          <JourEnPrieres className="mx-auto -mt-[110px] max-w-[1200px]" />
        </div>
        <QuiSommesNous />
        <MotDuPresident />
        <RappelDuJour />
        <Agenda {...evenements} donnees={aVenir} />
        <Actualites {...actualites} />
        <ApercuGalerie {...galerie} />
        <Bibliotheque {...ressources} />
        <Application />
        <Rejoindre />
      </main>
      <InstallPromptBanner />
      <Footer />
    </div>
  )
}
