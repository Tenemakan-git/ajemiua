"use client"

import Link from "next/link"
import { BookOpen, CalendarDays, Images, MapPin, MessageCircle, type LucideIcon } from "lucide-react"
import { DateDuJour } from "@/components/back-office/coque-bureau"
import { LigneEvenement } from "@/components/back-office/ligne-evenement"
import { CarteMembre, moisAdhesion } from "@/components/back-office/membre/carte-membre"
import { EtiquettesInscription } from "@/components/back-office/membre/carte-inscription"
import { TitreEspace, useEspaceMembre } from "@/components/back-office/membre/coque-membre"
import { PrieresDuJour, ProchainePriere } from "@/components/back-office/membre/prieres-du-jour"
import { RappelDuJourCarte } from "@/components/back-office/membre/rappel-du-jour-carte"
import { Carte, Etiquette, LienBouton, MessageErreur, Squelette, TitreCarte, Vide } from "@/components/back-office/ui"
import { useMesInscriptions } from "@/hooks/use-mes-inscriptions"
import { lienEvenement } from "@/lib/evenements"

const ACCES_RAPIDES: { label: string; detail: string; href: string; icone: LucideIcon }[] = [
  { label: "Événements", detail: "S'inscrire aux prochains", href: "/evenements", icone: CalendarDays },
  { label: "Bibliothèque", detail: "Livres, cours, audios", href: "/resources", icone: BookOpen },
  { label: "Espaces de prière", detail: "Horaires et lieux", href: "/prayer-spaces", icone: MapPin },
  { label: "Galerie", detail: "Photos des activités", href: "/galerie", icone: Images },
]

export default function AccueilMonEspace() {
  const { user } = useEspaceMembre()
  const { aVenir, chargement, erreur, recharger } = useMesInscriptions()
  const depuis = moisAdhesion(user)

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
          <Carte className="flex flex-wrap items-center gap-6 bg-[linear-gradient(180deg,#FFFFFF,#F7FAF8)] p-[18px] sm:gap-[34px] sm:p-[30px]">
            <div className="flex w-full justify-center sm:w-auto">
              <CarteMembre user={user} className="max-w-[350px] sm:w-[330px] xl:w-[430px] xl:max-w-[430px]" />
            </div>
            <div className="min-w-[240px] flex-1">
              <h2 className="font-serif text-[26px] font-medium text-encre">Ta carte de membre</h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-gris">
                Ton nom, ta filière et ton matricule tels qu&apos;enregistrés par le bureau. Une information à corriger ?
                Mets-la à jour dans ton profil ou écris au bureau.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <LienBouton href="/profil/infos" variante="discret" taille="sm">
                  Mettre à jour mes informations
                </LienBouton>
              </div>
            </div>
          </Carte>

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
                aVenir.slice(0, 3).map(({ evenement }) => (
                  <LigneEvenement
                    key={evenement.id}
                    evenement={evenement}
                    complement={<EtiquettesInscription user={user} evenement={evenement} delai avecType={false} />}
                    actions={
                      <LienBouton href={lienEvenement(evenement)} variante="discret" taille="sm">
                        Voir
                        <span className="sr-only"> {evenement.titre}</span>
                      </LienBouton>
                    }
                  />
                ))
              )}
            </div>
          </Carte>

          <section aria-labelledby="acces-rapides">
            <h2 id="acces-rapides" className="mb-3.5 font-serif text-2xl font-medium text-encre">
              Accès rapides
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-[18px] xl:grid-cols-4">
              {ACCES_RAPIDES.map(({ label, detail, href, icone: Icone }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex min-w-0 flex-col gap-2.5 rounded-[18px] border border-trait bg-white p-4 transition-colors hover:border-vert"
                >
                  <Icone className="size-[22px] text-vert" strokeWidth={1.8} aria-hidden="true" />
                  <span className="font-bold text-encre">{label}</span>
                  <span className="text-[13px] text-gris">{detail}</span>
                </Link>
              ))}
            </div>
          </section>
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
    </>
  )
}
