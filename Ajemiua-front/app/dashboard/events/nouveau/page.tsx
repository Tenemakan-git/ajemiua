"use client"

import { useRouter } from "next/navigation"
import { Lock } from "lucide-react"
import { PageBureau } from "@/components/back-office/coque-bureau"
import { FormulaireEvenement } from "@/components/back-office/evenements/formulaire-evenement"
import { valeursInitiales } from "@/components/back-office/evenements/outils"
import { LienBouton, MessageErreur, Squelette, Vide } from "@/components/back-office/ui"
import { useChargement } from "@/hooks/use-chargement"
import { usePermissions } from "@/hooks/use-permissions"
import { DataService } from "@/lib/api/data"
import type { Evenement } from "@/types"

/** /dashboard/events/nouveau — `?copie=<id>` pré-remplit le formulaire avec un événement existant */
export default function NouvelEvenement({ searchParams }: { searchParams?: { copie?: string } }) {
  const router = useRouter()
  const { can } = usePermissions()
  const idCopie = Number(searchParams?.copie) || null
  const copie = useChargement<Evenement | null>(
    () => (idCopie && can("events:read") ? DataService.getEvenementById(idCopie) : Promise.resolve(null)),
    null,
    [idCopie],
  )

  if (!can("events:create")) {
    return (
      <PageBureau surtitre="Événements · Nouveau" titre="Nouvel événement">
        <Vide icone={Lock} titre="Accès refusé" texte="Votre rôle ne permet pas de créer des événements." />
      </PageBureau>
    )
  }

  // Une copie garde le texte, les dates, le lieu et le lien, mais pas l'affiche ni les fichiers
  const initial = copie.donnees
    ? {
        ...valeursInitiales(copie.donnees),
        archive: false,
        ressource: copie.donnees.type_resource === "lien" ? ("lien" as const) : ("aucune" as const),
      }
    : undefined

  return (
    <PageBureau
      surtitre="Événements · Nouveau"
      titre="Nouvel événement"
      sousTitre={
        copie.donnees
          ? `Copie de « ${copie.donnees.titre} » : l'affiche et les fichiers ne sont pas repris, pensez à ajuster les dates.`
          : undefined
      }
      actions={
        <LienBouton href="/dashboard/events" variante="discret" taille="sm">
          Retour à la liste
        </LienBouton>
      }
    >
      {idCopie && copie.erreur ? (
        <MessageErreur onReessayer={copie.recharger}>{copie.erreur}</MessageErreur>
      ) : idCopie && copie.chargement ? (
        <Squelette lignes={6} />
      ) : (
        <FormulaireEvenement
          key={copie.donnees?.id ?? "vide"}
          initial={initial}
          onEnregistre={() => router.push("/dashboard/events")}
        />
      )}
    </PageBureau>
  )
}
