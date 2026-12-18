"use client"

import { api } from "@/lib/api"
import { useCallback, useState } from "react"
import { useRouter } from "next/navigation"
import { CalendarX, Copy, ExternalLink, Lock, Trash2 } from "lucide-react"
import { PageBureau } from "@/components/back-office/coque-bureau"
import { FormulaireEvenement } from "@/components/back-office/evenements/formulaire-evenement"
import { ListeInscrits } from "@/components/back-office/evenements/inscrits-evenement"
import { Pointage } from "@/components/back-office/evenements/pointage"
import { estBrouillon, estEnLigne } from "@/components/back-office/evenements/outils"
import { SuppressionEvenement } from "@/components/back-office/evenements/suppression-evenement"
import { Bouton, LienBouton, MessageErreur, Squelette, Vide } from "@/components/back-office/ui"
import { useChargement } from "@/hooks/use-chargement"
import { usePermissions } from "@/hooks/use-permissions"
import { lienEvenement } from "@/lib/evenements"
import type { Evenement, InscriptionEvenement } from "@/types"

export default function EditionEvenement({ params }: { params: { id: string } }) {
  const router = useRouter()
  const { can } = usePermissions()
  const id = Number(params.id)
  const peutLire = can("events:read")

  const evenement = useChargement<Evenement | null>(
    () => (peutLire && id ? api.evenements.detail(id) : Promise.resolve(null)),
    null,
    [id, peutLire],
  )
  const inscrits = useChargement<InscriptionEvenement[]>(
    () => (peutLire && id ? api.inscriptions.lister(id) : Promise.resolve([])),
    [],
    [id, peutLire],
  )
  const [aSupprimer, setASupprimer] = useState<Evenement | null>(null)
  const { setDonnees: setInscrits } = inscrits
  const majInscrit = useCallback(
    (i: InscriptionEvenement) => setInscrits((l) => l.map((x) => (x.id === i.id ? i : x))),
    [setInscrits],
  )

  if (!peutLire) {
    return (
      <PageBureau surtitre="Événements" titre="Événement">
        <Vide icone={Lock} titre="Accès refusé" texte="Votre rôle ne permet pas de consulter les événements." />
      </PageBureau>
    )
  }

  const e = evenement.donnees
  if (evenement.chargement && !e) {
    return (
      <PageBureau surtitre="Événements · Modifier" titre="Chargement…">
        <Squelette lignes={6} />
      </PageBureau>
    )
  }
  if (!e) {
    return (
      <PageBureau surtitre="Événements" titre="Événement introuvable">
        {evenement.erreur ? (
          <MessageErreur onReessayer={evenement.recharger}>{evenement.erreur}</MessageErreur>
        ) : (
          <Vide icone={CalendarX} titre="Cet événement n'existe pas" texte="Il a peut-être été supprimé." />
        )}
        <LienBouton href="/dashboard/events" variante="discret" taille="sm" className="self-start">
          Retour aux événements
        </LienBouton>
      </PageBureau>
    )
  }

  const peutModifier = can("events:update")
  // Garde le compteur de la liste à jour quand une inscription est supprimée
  const nbInscrits = inscrits.chargement ? (e.inscriptions_count ?? 0) : inscrits.donnees.length

  return (
    <PageBureau
      surtitre={peutModifier ? "Événements · Modifier" : "Événements"}
      titre={e.titre}
      actions={
        <>
          {estEnLigne(e) && (
            <LienBouton href={lienEvenement(e)} target="_blank" variante="discret" taille="sm">
              <ExternalLink className="size-4" strokeWidth={1.9} aria-hidden="true" />
              Voir sur le site
            </LienBouton>
          )}
          {can("events:create") && (
            <LienBouton href={`/dashboard/events/nouveau?copie=${e.id}`} variante="discret" taille="sm">
              <Copy className="size-4" strokeWidth={1.9} aria-hidden="true" />
              Dupliquer
            </LienBouton>
          )}
        </>
      }
    >
      {!peutModifier && (
        <p className="rounded-2xl bg-bleu-pale px-4 py-3 text-sm text-surtitre">
          Lecture seule : votre rôle ne permet pas de modifier cet événement.
        </p>
      )}

      <FormulaireEvenement
        evenement={e}
        lectureSeule={!peutModifier}
        onEnregistre={(maj) => evenement.setDonnees(maj)}
        inscrits={{
          nombre: nbInscrits,
          contenu: (
            <>
              {peutModifier && !estBrouillon(e) && inscrits.donnees.length > 0 && (
                <Pointage evenementId={e.id} inscrits={inscrits.donnees} onPointe={majInscrit} />
              )}

              <ListeInscrits
                inscrits={inscrits.donnees}
                chargement={inscrits.chargement}
                erreur={inscrits.erreur}
                onRecharger={inscrits.recharger}
                onSupprime={(idInscription) => inscrits.setDonnees((l) => l.filter((i) => i.id !== idInscription))}
                onPresence={peutModifier ? majInscrit : undefined}
                peutSupprimer={can("events:delete")}
                titreEvenement={e.titre}
              />
            </>
          ),
        }}
        actionDanger={
          can("events:delete") && (
            <Bouton
              variante="discret"
              taille="sm"
              className="text-[#9A2D1F] hover:border-[#9A2D1F]"
              onClick={() => setASupprimer({ ...e, inscriptions_count: nbInscrits })}
            >
              <Trash2 className="size-4" strokeWidth={1.9} aria-hidden="true" />
              Supprimer
            </Bouton>
          )
        }
      />

      <SuppressionEvenement
        evenement={aSupprimer}
        onFermer={() => setASupprimer(null)}
        onSupprime={() => router.push("/dashboard/events")}
      />
    </PageBureau>
  )
}
