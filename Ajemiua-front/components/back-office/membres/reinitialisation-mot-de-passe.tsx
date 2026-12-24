"use client"

import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { api, type Identifiants } from "@/lib/api"
import { Bouton, MessageErreur } from "@/components/back-office/ui"
import type { User } from "@/types"
import { CarteIdentifiants } from "./carte-identifiants"
import { nomComplet } from "./outils"

/**
 * Réinitialisation du mot de passe d'un membre par le bureau :
 * confirmation, puis identifiants provisoires à lui transmettre.
 */
export function ReinitialisationMotDePasse({
  membre,
  onFermer,
  onReinitialise,
}: {
  membre: User | null
  onFermer: () => void
  /** le membre doit maintenant changer son mot de passe */
  onReinitialise?: (membre: User) => void
}) {
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [identifiants, setIdentifiants] = useState<Identifiants | null>(null)

  useEffect(() => {
    if (!membre) return
    setErreur(null)
    setIdentifiants(null)
  }, [membre])

  const nom = membre ? nomComplet(membre) || membre.matricule : ""

  const confirmer = async () => {
    if (!membre) return
    setEnvoi(true)
    setErreur(null)
    try {
      const r = await api.membres.reinitialiserMotDePasse(membre.id)
      setIdentifiants(r.credentials)
      onReinitialise?.({ ...membre, password_changed: false })
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "La réinitialisation a échoué.")
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <Dialog open={!!membre} onOpenChange={(v) => !v && !envoi && onFermer()}>
      <DialogContent className="max-w-[calc(100%-1.5rem)] gap-4 rounded-[22px] sm:max-w-[460px]">
        <DialogTitle className="font-serif text-2xl font-normal text-encre">
          {identifiants ? "Mot de passe réinitialisé" : "Réinitialiser le mot de passe ?"}
        </DialogTitle>
        <DialogDescription className="text-sm text-texte">
          {identifiants
            ? `Transmets ces identifiants à ${nom}. Un nouveau mot de passe lui sera demandé à sa prochaine connexion.`
            : `Le mot de passe de ${nom} redevient le mot de passe provisoire et ses sessions ouvertes sont fermées. Un nouveau mot de passe lui sera demandé à sa prochaine connexion.`}
        </DialogDescription>
        {erreur && <MessageErreur>{erreur}</MessageErreur>}
        {identifiants && (
          <CarteIdentifiants nom={nom} matricule={identifiants.matricule} motDePasse={identifiants.password} reinitialisation />
        )}
        <div className="flex flex-wrap justify-end gap-2.5 pt-1">
          {identifiants ? (
            <Bouton taille="sm" onClick={onFermer}>
              Terminé
            </Bouton>
          ) : (
            <>
              <Bouton variante="discret" taille="sm" onClick={onFermer} disabled={envoi}>
                Annuler
              </Bouton>
              <Bouton taille="sm" onClick={confirmer} disabled={envoi}>
                {envoi && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                Réinitialiser
              </Bouton>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
