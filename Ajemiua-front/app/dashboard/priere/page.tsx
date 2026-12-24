"use client"

import { Clock, Globe } from "lucide-react"
import { PageBureau } from "@/components/back-office/coque-bureau"
import { CarteEspaces } from "@/components/back-office/priere/carte-espaces"
import { CarteHoraires } from "@/components/back-office/priere/carte-horaires"
import { SignalementsEspaces } from "@/components/back-office/priere/signalements"
import { LienBouton, Vide } from "@/components/back-office/ui"
import { usePermissions } from "@/hooks/use-permissions"

export default function PagePriere() {
  const { can } = usePermissions()
  const horaires = can("prayer_times:read")
  const espaces = can("prayer_spaces:read")

  return (
    <PageBureau
      surtitre="Prière"
      titre="Horaires et espaces de prière"
      sousTitre="L'adhan est joué sur les téléphones des membres qui l'ont activé. La grille active la plus récente s'affiche sur le site."
      actions={
        <LienBouton href="/prayer-spaces" variante="discret" taille="sm">
          <Globe className="size-[17px]" strokeWidth={1.9} aria-hidden="true" />
          Voir sur le site
        </LienBouton>
      }
    >
      {espaces && <SignalementsEspaces />}
      {horaires || espaces ? (
        <div className="flex flex-wrap items-start gap-5">
          {horaires && <CarteHoraires />}
          {espaces && <CarteEspaces />}
        </div>
      ) : (
        <Vide icone={Clock} titre="Accès refusé" texte="Vous n'avez pas la permission de consulter les horaires ni les espaces de prière." />
      )}
    </PageBureau>
  )
}
