"use client"

import { api, ErreurApi } from "@/lib/api"
import { useState, type FormEvent, type ReactNode } from "react"
import { Check, X } from "lucide-react"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Bouton } from "@/components/site/elements"

const CHAMP =
  "w-full rounded-[14px] border border-bordure bg-[#F6F9F7] px-4 text-[15px] text-encre placeholder:text-[#8A988F] focus:border-vert focus:bg-white focus:outline-none focus:ring-2 focus:ring-vert/15"

function Champ({ libelle, requis, erreur, children }: { libelle: string; requis?: boolean; erreur?: string; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-[1_1_200px] flex-col gap-1.5">
      <span className="text-sm font-semibold">
        {libelle} {requis && <span className="text-bleu-fonce">*</span>}
      </span>
      {children}
      {erreur && <span className="text-[13px] text-[#9A2D1F]">{erreur}</span>}
    </label>
  )
}

/** « Signaler un espace » : le lieu part au bureau, qui le vérifie avant de l'ajouter à la liste. */
export function SignalerEspace({ ouvert, onFermer }: { ouvert: boolean; onFermer: () => void }) {
  const [envoi, setEnvoi] = useState(false)
  const [envoye, setEnvoye] = useState(false)
  const [erreurs, setErreurs] = useState<Record<string, string>>({})

  const fermer = () => {
    onFermer()
    setTimeout(() => {
      setEnvoye(false)
      setErreurs({})
    }, 200)
  }

  const envoyer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    const lire = (cle: string) => String(d.get(cle) ?? "").trim()
    setEnvoi(true)
    setErreurs({})
    try {
      await api.signalements.envoyer({
        nom: lire("nom"),
        campus: lire("campus"),
        lieu: lire("lieu"),
        details: lire("details"),
        contact: lire("contact"),
      })
      setEnvoye(true)
    } catch (err) {
      if (err instanceof ErreurApi && Object.keys(err.champs).length) setErreurs(err.champs)
      else setErreurs({ general: err instanceof Error ? err.message : "L'envoi a échoué. Réessayez dans un instant." })
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <Dialog open={ouvert} onOpenChange={(o) => !o && fermer()}>
      <DialogContent className="max-h-[94vh] max-w-[calc(100%-1.5rem)] gap-0 overflow-y-auto rounded-[26px] border-0 p-0 sm:max-w-[560px] [&>button]:hidden">
        <div className="flex items-start justify-between gap-4 border-b border-trait px-6 pb-4 pt-6 sm:px-8">
          <div className="flex flex-col gap-1.5">
            <DialogTitle className="font-serif text-[28px] font-medium leading-[1.15]">Signaler un espace</DialogTitle>
            <DialogDescription className="text-[15px] leading-normal text-texte">
              Le bureau vérifie le lieu avant de l’ajouter à la liste.
            </DialogDescription>
          </div>
          <DialogClose className="inline-flex size-10 flex-none items-center justify-center rounded-full border border-trait text-gris hover:text-encre" aria-label="Fermer">
            <X className="size-[18px]" aria-hidden="true" />
          </DialogClose>
        </div>
        {envoye ? (
          <div className="flex flex-col items-center gap-3 px-6 py-10 text-center sm:px-8">
            <span className="inline-flex size-14 items-center justify-center rounded-full bg-[#E2F3EA] text-vert">
              <Check className="size-7" aria-hidden="true" />
            </span>
            <p className="font-serif text-2xl">Merci, c’est envoyé</p>
            <p className="max-w-[26em] text-[15px] leading-normal text-texte">Le bureau va vérifier ce lieu, puis l’ajoutera aux espaces de prière.</p>
            <Bouton className="mt-2" onClick={fermer}>
              Fermer
            </Bouton>
          </div>
        ) : (
          <form onSubmit={envoyer} className="flex flex-col gap-4 px-6 pb-6 pt-5 sm:px-8 sm:pb-8">
            <div className="flex flex-wrap gap-4">
              <Champ libelle="Nom du lieu" requis erreur={erreurs.nom}>
                <input name="nom" required maxLength={150} placeholder="Salle de prière du bâtiment C" className={`${CHAMP} min-h-12`} />
              </Champ>
              <Champ libelle="Campus" erreur={erreurs.campus}>
                <input name="campus" maxLength={150} placeholder="Campus 2" className={`${CHAMP} min-h-12`} />
              </Champ>
            </div>
            <Champ libelle="Où exactement ?" requis erreur={erreurs.lieu}>
              <input name="lieu" required maxLength={255} placeholder="Rez-de-chaussée, à côté de la cafétéria" className={`${CHAMP} min-h-12`} />
            </Champ>
            <Champ libelle="Détails" erreur={erreurs.details}>
              <textarea
                name="details"
                rows={3}
                maxLength={1000}
                placeholder="Ablutions, espace sœurs, horaires d’ouverture…"
                className={`${CHAMP} py-3`}
              />
            </Champ>
            <Champ libelle="Votre téléphone ou e-mail" erreur={erreurs.contact}>
              <input name="contact" maxLength={120} placeholder="Pour que le bureau puisse vous recontacter" className={`${CHAMP} min-h-12`} />
            </Champ>
            {erreurs.general && <p className="text-sm text-[#9A2D1F]">{erreurs.general}</p>}
            <div className="flex justify-end">
              <Bouton type="submit" disabled={envoi}>
                {envoi ? "Envoi…" : "Envoyer au bureau"}
              </Bouton>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
