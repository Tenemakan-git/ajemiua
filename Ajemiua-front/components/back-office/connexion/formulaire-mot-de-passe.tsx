"use client"

import { useState, type ReactNode } from "react"
import { Check } from "lucide-react"
import { AuthService } from "@/lib/api/auth"
import { cn } from "@/lib/utils"
import type { User } from "@/types"
import { Bouton, Champ, MessageErreur } from "../ui"
import { ChampMotDePasse } from "./champ-mot-de-passe"

export const MOT_DE_PASSE_PAR_DEFAUT = "Etudiant123"

// Mêmes règles que l'API (Ajemiua-back-nest/src/auth/password.ts : passwordProblems)
const TROP_COURANTS = ["password", "motdepasse", "12345678", "azerty123", "etudiant123", "adminpassword"]

interface Regle {
  label: string
  respectee: (mdp: string, user: Partial<User>) => boolean
}

export const REGLES_MOT_DE_PASSE: Regle[] = [
  { label: "Au moins 8 caractères", respectee: (m) => m.length >= 8 },
  { label: "Pas uniquement des chiffres", respectee: (m) => m.length > 0 && !/^\d+$/.test(m) },
  {
    label: "Sans ton nom, prénom, matricule ni téléphone",
    respectee: (m, u) => {
      const bas = m.toLowerCase()
      return (
        m.length > 0 &&
        ![u.matricule, u.nom, u.prenom, u.telephone].some((c) => c && c.length >= 3 && bas.includes(c.toLowerCase()))
      )
    },
  },
  {
    label: `Différent de ${MOT_DE_PASSE_PAR_DEFAUT} et des mots de passe trop courants`,
    respectee: (m) => m.length > 0 && !TROP_COURANTS.includes(m.toLowerCase()),
  },
]

/** Les règles, cochées au fur et à mesure de la saisie */
export function ReglesMotDePasse({ motDePasse, user }: { motDePasse: string; user: Partial<User> }) {
  return (
    <ul aria-label="Règles du mot de passe" className="grid grid-cols-1 gap-2 text-[13px] sm:grid-cols-2">
      {REGLES_MOT_DE_PASSE.map(({ label, respectee }) => {
        const ok = respectee(motDePasse, user)
        return (
          <li key={label} className={cn("flex items-start gap-2", ok ? "text-[#0B5E3B]" : "text-gris")}>
            <span
              aria-hidden="true"
              className={cn(
                "mt-px inline-flex size-5 flex-none items-center justify-center rounded-md border-[1.5px]",
                ok ? "border-vert bg-vert text-white" : "border-[#B9C7BF] bg-white",
              )}
            >
              {ok && <Check className="size-3.5" strokeWidth={3} />}
            </span>
            <span>
              {label}
              <span className="sr-only">{ok ? " : respectée" : " : pas encore respectée"}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Changement de mot de passe (ancien, nouveau, confirmation) avec les règles de l'API.
 * Utilisé à la première connexion et dans Mon profil.
 */
export function FormulaireMotDePasse({
  user,
  libelleAncien = "Mot de passe actuel",
  aideAncien,
  libelleBouton = "Changer le mot de passe",
  boutonPleineLargeur,
  onSucces,
}: {
  user: Partial<User>
  libelleAncien?: string
  aideAncien?: ReactNode
  libelleBouton?: string
  boutonPleineLargeur?: boolean
  onSucces: () => void | Promise<void>
}) {
  const [ancien, setAncien] = useState("")
  const [nouveau, setNouveau] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [erreurAncien, setErreurAncien] = useState<string | null>(null)

  const reglesOk = REGLES_MOT_DE_PASSE.every((r) => r.respectee(nouveau, user))
  const differentes = confirmation.length > 0 && confirmation !== nouveau

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur(null)
    setErreurAncien(null)
    if (!ancien) return setErreurAncien("Saisis ton mot de passe actuel.")
    if (!reglesOk) return setErreur("Le nouveau mot de passe ne respecte pas encore toutes les règles.")
    if (nouveau !== confirmation) return setErreur("Les deux mots de passe ne correspondent pas.")
    if (nouveau === ancien) return setErreur("Le nouveau mot de passe doit être différent de l'actuel.")
    setEnvoi(true)
    try {
      await AuthService.changePassword({ old_password: ancien, new_password: nouveau })
      setAncien("")
      setNouveau("")
      setConfirmation("")
      await onSucces()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Le changement de mot de passe a échoué."
      if (/ancien mot de passe/i.test(message)) setErreurAncien("Ce mot de passe est incorrect.")
      else setErreur(message)
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <form onSubmit={envoyer} noValidate className="flex flex-col gap-4">
      <Champ label={libelleAncien} aide={aideAncien} erreur={erreurAncien}>
        {(id) => (
          <ChampMotDePasse
            id={id}
            value={ancien}
            onChange={(e) => setAncien(e.target.value)}
            autoComplete="current-password"
            required
            aria-invalid={Boolean(erreurAncien)}
            disabled={envoi}
          />
        )}
      </Champ>
      <Champ label="Nouveau mot de passe">
        {(id) => (
          <ChampMotDePasse
            id={id}
            value={nouveau}
            onChange={(e) => setNouveau(e.target.value)}
            autoComplete="new-password"
            placeholder="8 caractères minimum"
            required
            disabled={envoi}
          />
        )}
      </Champ>
      <ReglesMotDePasse motDePasse={nouveau} user={user} />
      <Champ label="Confirmer le mot de passe" erreur={differentes ? "Les deux mots de passe ne correspondent pas." : null}>
        {(id) => (
          <ChampMotDePasse
            id={id}
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            autoComplete="new-password"
            placeholder="Retape le nouveau mot de passe"
            required
            aria-invalid={differentes}
            disabled={envoi}
          />
        )}
      </Champ>
      {erreur && <MessageErreur>{erreur}</MessageErreur>}
      <Bouton
        type="submit"
        variante="vert"
        taille={boutonPleineLargeur ? "md" : "sm"}
        disabled={envoi}
        className={cn("mt-1", boutonPleineLargeur ? "w-full" : "self-start")}
      >
        {envoi ? "Enregistrement…" : libelleBouton}
      </Bouton>
    </form>
  )
}
