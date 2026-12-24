"use client"

import { Download } from "lucide-react"
import { CarteMembre } from "@/components/back-office/membre/carte-membre"
import { TitreEspace, useEspaceMembre } from "@/components/back-office/membre/coque-membre"
import { Bouton, Carte, LienBouton } from "@/components/back-office/ui"

/** Ma carte de membre : la carte en grand, son mode d'emploi, téléchargement (PDF via l'impression) */
export default function MaCarte() {
  const { user } = useEspaceMembre()
  const enregistre = user.genre === "F" ? "enregistrée comme présente" : "enregistré comme présent"

  return (
    <>
      <TitreEspace
        titre="Ma carte de membre"
        sousTitre="À montrer à l'entrée des événements et des activités de l'association."
      />
      <Carte className="flex flex-wrap items-center gap-[34px] bg-[linear-gradient(180deg,#FFFFFF,#F7FAF8)] p-[18px] sm:p-[30px]">
        <div className="flex w-full justify-center lg:w-auto">
          <div data-impression="carte" className="w-full max-w-[680px] lg:w-[560px] xl:w-[680px]">
            <CarteMembre user={user} />
          </div>
        </div>
        <div className="min-w-[240px] flex-1">
          <h2 className="font-serif text-[26px] font-medium text-encre">Comment l&apos;utiliser</h2>
          <p className="mt-2.5 text-[15px] leading-relaxed text-gris">
            Ta carte officielle de l&apos;AJEMIUA. Montre le QR code à l&apos;entrée des événements pour être{" "}
            {enregistre}. La carte reste disponible hors connexion dans l&apos;application.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Bouton
              variante="vert"
              taille="sm"
              onClick={() => window.print()}
              title="Ouvre l'impression : choisis « Enregistrer au format PDF » pour garder la carte"
            >
              <Download className="size-4" strokeWidth={1.9} aria-hidden="true" />
              Télécharger la carte
            </Bouton>
            <LienBouton href="/profil/infos" variante="discret" taille="sm">
              Mettre à jour ma photo
            </LienBouton>
          </div>
        </div>
      </Carte>
    </>
  )
}
