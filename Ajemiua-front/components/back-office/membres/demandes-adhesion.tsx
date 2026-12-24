"use client"

import { useState } from "react"
import { Inbox } from "lucide-react"
import { api, messageErreur, type Identifiants } from "@/lib/api"
import { ChoixSegmente } from "@/components/back-office/choix-segmente"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import type { Chargement } from "@/hooks/use-chargement"
import { dateCourte } from "@/lib/dates"
import type { DemandeAdhesion } from "@/types"
import {
  Avatar,
  Bouton,
  Carte,
  Champ,
  CLASSE_ZONE_TEXTE,
  Etiquette,
  MessageErreur,
  Squelette,
  Vide,
  type Ton,
} from "../ui"
import { CarteIdentifiants } from "./carte-identifiants"

const STATUTS: Record<DemandeAdhesion["statut"], { label: string; ton: Ton }> = {
  en_attente: { label: "En attente", ton: "or" },
  validee: { label: "Validée", ton: "ok" },
  refusee: { label: "Refusée", ton: "rouge" },
}

type Vue = "attente" | "traitees"
const nomDe = (d: DemandeAdhesion) => `${d.prenom} ${d.nom}`

/** Onglet « Demandes » des membres : valider (crée le compte) ou refuser les demandes d'adhésion */
export function DemandesAdhesion({
  etat,
  peutTraiter,
  onMembreCree,
}: {
  etat: Chargement<DemandeAdhesion[]>
  peutTraiter: boolean
  onMembreCree: () => void
}) {
  const [vue, setVue] = useState<Vue>("attente")
  const [enCours, setEnCours] = useState<number | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [cree, setCree] = useState<{ nom: string; identifiants: Identifiants } | null>(null)
  const [aRefuser, setARefuser] = useState<DemandeAdhesion | null>(null)
  const [motif, setMotif] = useState("")

  const visibles = etat.donnees.filter((d) => (vue === "attente") === (d.statut === "en_attente"))

  const traiter = async (d: DemandeAdhesion, action: () => Promise<DemandeAdhesion>) => {
    setEnCours(d.id)
    setErreur(null)
    try {
      const maj = await action()
      etat.setDonnees((l) => l.map((x) => (x.id === maj.id ? maj : x)))
      return true
    } catch (e) {
      setErreur(`${nomDe(d)} : ${messageErreur(e)}`)
      return false
    } finally {
      setEnCours(null)
    }
  }

  const valider = (d: DemandeAdhesion) =>
    traiter(d, async () => {
      const { demande, credentials } = await api.adhesions.valider(d.id)
      setCree({ nom: nomDe(d), identifiants: credentials })
      onMembreCree()
      return demande
    })

  const refuser = async () => {
    if (!aRefuser) return
    await traiter(aRefuser, () => api.adhesions.refuser(aRefuser.id, motif.trim()))
    setARefuser(null)
  }

  if (etat.erreur) return <MessageErreur onReessayer={etat.recharger}>{etat.erreur}</MessageErreur>
  if (etat.chargement) return <Squelette lignes={4} />

  return (
    <div className="flex flex-col gap-4">
      <ChoixSegmente<Vue>
        legende={<span className="sr-only">Demandes à afficher</span>}
        valeur={vue}
        onChange={setVue}
        options={[
          { valeur: "attente", label: "À traiter" },
          { valeur: "traitees", label: "Déjà traitées" },
        ]}
      />
      {erreur && <MessageErreur>{erreur}</MessageErreur>}

      {visibles.length === 0 ? (
        <Vide
          icone={Inbox}
          titre={vue === "attente" ? "Aucune demande à traiter" : "Aucune demande traitée"}
          texte="Les demandes envoyées depuis la page « Devenir membre » arrivent ici."
        />
      ) : (
        <Carte className="px-5 py-1 sm:px-6">
          <ul>
            {visibles.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-[#EEF2EF] py-4 first:border-t-0">
                <Avatar nom={nomDe(d)} taille={42} />
                <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <b className="text-encre">{nomDe(d)}</b>
                    <Etiquette ton={STATUTS[d.statut].ton}>{STATUTS[d.statut].label}</Etiquette>
                  </span>
                  <span className="text-[13px] text-gris">
                    {[d.filiere, d.niveau, d.genre === "F" ? "Sœur" : "Frère"].filter(Boolean).join(" · ")}
                  </span>
                  <span className="break-words text-[13px] text-texte">
                    {[d.telephone, d.email].filter(Boolean).join(" · ")}
                  </span>
                  <span className="text-[13px] text-gris">
                    Reçue le {dateCourte(d.created_at)}
                    {d.traite_par && `, traitée par ${d.traite_par}`}
                    {d.matricule && ` · ${d.matricule}`}
                    {d.motif_refus && ` · Motif : ${d.motif_refus}`}
                  </span>
                </div>
                {d.statut === "en_attente" && peutTraiter && (
                  <span className="flex flex-none gap-2">
                    <Bouton
                      variante="discret"
                      taille="sm"
                      disabled={enCours !== null}
                      onClick={() => {
                        setMotif("")
                        setARefuser(d)
                      }}
                    >
                      Refuser<span className="sr-only"> la demande de {nomDe(d)}</span>
                    </Bouton>
                    <Bouton taille="sm" disabled={enCours !== null} onClick={() => valider(d)}>
                      {enCours === d.id ? "Un instant…" : "Valider"}
                      <span className="sr-only"> la demande de {nomDe(d)}</span>
                    </Bouton>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Carte>
      )}

      <Dialog open={!!cree} onOpenChange={(o) => !o && setCree(null)}>
        <DialogContent className="max-w-[calc(100%-1.5rem)] gap-4 rounded-[22px] sm:max-w-[500px]">
          <DialogTitle className="font-serif text-2xl font-normal text-encre">Demande validée</DialogTitle>
          <DialogDescription className="text-sm text-texte">
            Aucun message ne part automatiquement : transmets ces identifiants par SMS, WhatsApp ou e-mail.
          </DialogDescription>
          {cree && <CarteIdentifiants nom={cree.nom} matricule={cree.identifiants.matricule} motDePasse={cree.identifiants.password} />}
          <Bouton taille="sm" className="self-end" onClick={() => setCree(null)}>
            Terminé
          </Bouton>
        </DialogContent>
      </Dialog>

      <Dialog open={!!aRefuser} onOpenChange={(o) => !o && enCours === null && setARefuser(null)}>
        <DialogContent className="max-w-[calc(100%-1.5rem)] gap-4 rounded-[22px] sm:max-w-[460px]">
          <DialogTitle className="font-serif text-2xl font-normal text-encre">Refuser cette demande ?</DialogTitle>
          <DialogDescription className="text-sm text-texte">
            {aRefuser && `Aucun compte ne sera créé pour ${nomDe(aRefuser)}, qui pourra refaire une demande plus tard.`}
          </DialogDescription>
          <Champ label="Motif" aide="Facultatif, visible seulement du bureau.">
            {(id) => (
              <textarea id={id} rows={3} maxLength={255} className={CLASSE_ZONE_TEXTE} value={motif} onChange={(e) => setMotif(e.target.value)} />
            )}
          </Champ>
          <div className="flex flex-wrap justify-end gap-2.5">
            <Bouton variante="discret" taille="sm" onClick={() => setARefuser(null)} disabled={enCours !== null}>
              Annuler
            </Bouton>
            <Bouton taille="sm" className="bg-[#9A2D1F] hover:bg-[#7A2418]" onClick={refuser} disabled={enCours !== null}>
              Refuser la demande
            </Bouton>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
