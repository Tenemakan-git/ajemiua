"use client"

import { useState } from "react"
import { CalendarDays, History, MessageCircle } from "lucide-react"
import { LigneEvenement } from "@/components/back-office/ligne-evenement"
import { CarteInscription } from "@/components/back-office/membre/carte-inscription"
import { TitreEspace, accorder, useEspaceMembre } from "@/components/back-office/membre/coque-membre"
import {
  Carte,
  Etiquette,
  LienBouton,
  MessageErreur,
  Onglets,
  Squelette,
  TitreCarte,
  Vide,
} from "@/components/back-office/ui"
import { useMesInscriptions } from "@/hooks/use-mes-inscriptions"
import { lienEvenement } from "@/lib/evenements"

type Vue = "a-venir" | "passes"

export default function MesEvenements() {
  const { user } = useEspaceMembre()
  const { aVenir, passees, chargement, erreur, recharger } = useMesInscriptions()
  const [vue, setVue] = useState<Vue>("a-venir")

  return (
    <>
      <TitreEspace
        titre="Mes événements"
        sousTitre="Tes inscriptions à venir et l'historique des événements auxquels tu t'es inscrit."
        actions={
          <LienBouton href="/evenements" variante="vert" taille="sm">
            <CalendarDays className="size-4" strokeWidth={1.9} aria-hidden="true" />
            Découvrir les événements
          </LienBouton>
        }
      />

      <Onglets<Vue>
        label="Mes inscriptions"
        actif={vue}
        onChange={setVue}
        onglets={[
          { cle: "a-venir", label: "À venir", nombre: chargement ? undefined : aVenir.length },
          { cle: "passes", label: "Passés", nombre: chargement ? undefined : passees.length },
        ]}
        className="mb-6"
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
        <div role="tabpanel" aria-label={vue === "a-venir" ? "À venir" : "Passés"} className="flex min-w-0 flex-col gap-[18px]">
          {erreur ? (
            <MessageErreur onReessayer={recharger}>{erreur}</MessageErreur>
          ) : chargement ? (
            <Squelette lignes={3} />
          ) : vue === "a-venir" ? (
            aVenir.length === 0 ? (
              <Vide
                icone={CalendarDays}
                titre="Aucune inscription à venir"
                texte="Les événements auxquels tu t'inscris apparaîtront ici."
                action={
                  <LienBouton href="/evenements" variante="vert" taille="sm">
                    Voir les prochains événements
                  </LienBouton>
                }
              />
            ) : (
              aVenir.map(({ evenement }, i) => (
                <CarteInscription key={evenement.id} user={user} evenement={evenement} enAvant={i === 0} />
              ))
            )
          ) : passees.length === 0 ? (
            <Vide icone={History} titre="Pas encore d'historique" texte="Les événements passés auxquels tu étais inscrit s'afficheront ici." />
          ) : (
            <Carte className="px-5 pb-2 pt-6 sm:px-7">
              <TitreCarte titre="Historique" action={<span className="text-sm text-gris">{passees.length} événement{passees.length > 1 ? "s" : ""}</span>} />
              <div className="mt-3">
                {passees.map(({ evenement }) => (
                  <LigneEvenement
                    key={evenement.id}
                    evenement={evenement}
                    complement={
                      <span>
                        <Etiquette ton="gris">{accorder(user, "Inscrit", "Inscrite")} · terminé</Etiquette>
                      </span>
                    }
                    actions={
                      <LienBouton href={lienEvenement(evenement)} variante="discret" taille="sm">
                        {evenement.pdfs?.length ? `Supports (${evenement.pdfs.length})` : "Voir"}
                        <span className="sr-only"> : {evenement.titre}</span>
                      </LienBouton>
                    }
                  />
                ))}
              </div>
            </Carte>
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-6">
          <Carte className="p-[22px]">
            <h2 className="font-serif text-[22px] font-medium text-encre">Un empêchement ?</h2>
            <p className="mb-4 mt-2 text-sm leading-relaxed text-gris">
              Tu ne peux pas annuler une inscription toi-même. Préviens le bureau : il retirera ton inscription.
            </p>
            <LienBouton href="/contact" variante="discret" taille="sm">
              <MessageCircle className="size-4" strokeWidth={1.9} aria-hidden="true" />
              Contacter le bureau
            </LienBouton>
          </Carte>
        </aside>
      </div>
    </>
  )
}
