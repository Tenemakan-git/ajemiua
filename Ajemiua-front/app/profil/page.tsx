"use client"

import { useState } from "react"
import { CalendarDays, MessageCircle, Ticket } from "lucide-react"
import { Billet } from "@/components/evenements/billet"
import { DateDuJour } from "@/components/back-office/coque-bureau"
import { LigneEvenement } from "@/components/back-office/ligne-evenement"
import { moisAdhesion } from "@/components/back-office/membre/carte-membre"
import { EtiquettesInscription } from "@/components/back-office/membre/carte-inscription"
import { Nouveautes } from "@/components/back-office/membre/nouveautes"
import { TitreEspace, useEspaceMembre } from "@/components/back-office/membre/coque-membre"
import { PrieresDuJour, ProchainePriere } from "@/components/back-office/membre/prieres-du-jour"
import { RappelDuJourCarte } from "@/components/back-office/membre/rappel-du-jour-carte"
import { Bouton, Carte, Etiquette, LienBouton, MessageErreur, Squelette, TitreCarte, Vide } from "@/components/back-office/ui"
import { useMesInscriptions, type MaParticipation } from "@/hooks/use-mes-inscriptions"
import { lienEvenement } from "@/lib/evenements"


export default function AccueilMonEspace() {
  const { user } = useEspaceMembre()
  const { aVenir, chargement, erreur, recharger } = useMesInscriptions()
  const depuis = moisAdhesion(user)
  const [billet, setBillet] = useState<MaParticipation | null>(null)

  return (
    <>
      <TitreEspace
        surtitre={<DateDuJour />}
        titre={`As-salamu alaykum, ${user.prenom}`}
        actions={
          <>
            <Etiquette ton="ok" point>
              Compte actif
            </Etiquette>
            {depuis && <Etiquette ton="gris">Membre depuis {depuis}</Etiquette>}
          </>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-7">
        <div className="flex min-w-0 flex-col gap-6 lg:gap-7">

          <ProchainePriere className="lg:hidden" />

          <Carte className="px-5 pb-2.5 pt-6 sm:px-7">
            <TitreCarte
              titre="Mes prochains événements"
              lien={aVenir.length > 0 ? { href: "/profil/evenements", label: "Tout voir" } : undefined}
            />
            <div className="mt-3.5 pb-4">
              {erreur ? (
                <MessageErreur onReessayer={recharger}>{erreur}</MessageErreur>
              ) : chargement ? (
                <Squelette lignes={2} />
              ) : aVenir.length === 0 ? (
                <Vide
                  icone={CalendarDays}
                  titre="Aucune inscription à venir"
                  texte="Inscris-toi à une conférence, un cours ou une sortie : tu la retrouveras ici."
                  action={
                    <LienBouton href="/evenements" variante="vert" taille="sm">
                      Découvrir les événements
                    </LienBouton>
                  }
                  className="border-0 py-8"
                />
              ) : (
                aVenir.slice(0, 3).map((p) => {
                  const { evenement, inscription } = p
                  return (
                  <LigneEvenement
                    key={evenement.id}
                    evenement={evenement}
                    complement={<EtiquettesInscription user={user} evenement={evenement} delai avecType={false} />}
                    actions={
                      inscription.code ? (
                        <Bouton variante="discret" taille="sm" onClick={() => setBillet(p)}>
                          <Ticket className="size-4" strokeWidth={1.9} aria-hidden="true" />
                          Mon billet
                          <span className="sr-only"> : {evenement.titre}</span>
                        </Bouton>
                      ) : (
                        <LienBouton href={lienEvenement(evenement)} variante="discret" taille="sm">
                          Voir
                          <span className="sr-only"> {evenement.titre}</span>
                        </LienBouton>
                      )
                    }
                  />
                  )
                })
              )}
            </div>
          </Carte>

          <Nouveautes />
        </div>

        <aside className="flex min-w-0 flex-col gap-6">
          <PrieresDuJour className="hidden lg:block" />
          <RappelDuJourCarte />
          <Carte className="p-[22px]">
            <h2 className="font-bold text-encre">Une question pour le bureau ?</h2>
            <p className="mb-3.5 mt-1.5 text-sm leading-normal text-gris">
              Une inscription à annuler, une information à corriger, une idée d&apos;activité : écris-nous.
            </p>
            <LienBouton href="/contact" variante="discret" taille="sm">
              <MessageCircle className="size-4" strokeWidth={1.9} aria-hidden="true" />
              Écrire au bureau
            </LienBouton>
          </Carte>
        </aside>
      </div>

      <Billet
        evenement={billet?.evenement ?? null}
        inscription={billet?.inscription ?? null}
        nom={`${user.prenom} ${user.nom}`}
        onFermer={() => setBillet(null)}
      />
    </>
  )
}
