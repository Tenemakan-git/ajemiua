"use client"

import { api, type ModificationMembre } from "@/lib/api"
import { useEffect, useState } from "react"
import { KeyRound } from "lucide-react"
import { Bouton, Coche, Interrupteur, MessageErreur, PanneauFormulaire } from "@/components/back-office/ui"
import { ChoixPhoto } from "@/components/back-office/choix-photo"
import type { Role, User } from "@/types"
import { ChampsIdentite, IDENTITE_VIDE, verifierIdentite, type Identite } from "./champs-identite"
import { MATRICULE_SYSTEME, libelleRole, nomComplet, rolesDe } from "./outils"

/** Modification d'un membre : photo, identité, rôles (avec `roles:update`), activation du compte et mot de passe */
export function PanneauModification({
  membre,
  onFermer,
  filieres,
  roles,
  peutGererRoles,
  idConnecte,
  onEnregistre,
  onPhotoChangee,
  onReinitialiser,
}: {
  membre: User | null
  onFermer: () => void
  filieres: string[]
  roles: Role[]
  peutGererRoles: boolean
  idConnecte?: number
  onEnregistre: (membre: User) => void
  /** la photo est enregistrée tout de suite (le panneau reste ouvert) */
  onPhotoChangee?: (membre: User) => void
  /** ouvre la réinitialisation du mot de passe */
  onReinitialiser?: (membre: User) => void
}) {
  const [valeurs, setValeurs] = useState<Identite>(IDENTITE_VIDE)
  const [rolesIds, setRolesIds] = useState<number[]>([])
  const [actif, setActif] = useState(true)
  const [erreurs, setErreurs] = useState<Partial<Record<keyof Identite, string>>>({})
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [photo, setPhoto] = useState<string | null>(null)
  const [envoiPhoto, setEnvoiPhoto] = useState(false)

  useEffect(() => {
    if (!membre) return
    setValeurs({
      nom: membre.nom ?? "",
      prenom: membre.prenom ?? "",
      telephone: membre.telephone ?? "",
      filiere: membre.filiere ?? "",
      niveau: membre.niveau ?? "",
      genre: membre.genre ?? "",
      email: membre.email ?? "",
    })
    setPhoto(membre.photo ?? null)
    setRolesIds(rolesDe(membre, roles).map((r) => r.id))
    setActif(membre.is_member)
    setErreurs({})
    setErreur(null)
  }, [membre, roles])

  const soiMeme = !!membre && membre.id === idConnecte
  const systeme = membre?.matricule === MATRICULE_SYSTEME
  const rolesModifiables = peutGererRoles && !soiMeme && !systeme
  const rolesAffiches = roles.length ? roles : membre ? rolesDe(membre) : []

  const enregistrer = async () => {
    if (!membre) return
    const e = verifierIdentite(valeurs)
    setErreurs(e)
    if (Object.keys(e).length) return
    const payload: ModificationMembre = {
      nom: valeurs.nom.trim(),
      prenom: valeurs.prenom.trim(),
      telephone: valeurs.telephone.trim(),
      filiere: valeurs.filiere.trim(),
      niveau: valeurs.niveau || null,
      genre: valeurs.genre,
      email: valeurs.email.trim() || null,
    }
    const avant = rolesDe(membre, roles).map((r) => r.id).sort().join(",")
    if (rolesModifiables && [...rolesIds].sort().join(",") !== avant) payload.roles_ids = rolesIds
    if (!soiMeme && actif !== membre.is_member) payload.is_member = actif
    setEnvoi(true)
    setErreur(null)
    try {
      onEnregistre(await api.membres.modifier(membre.id, payload))
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "Erreur lors de la modification.")
    } finally {
      setEnvoi(false)
    }
  }

  const changerPhoto = async (action: () => Promise<User>) => {
    setEnvoiPhoto(true)
    setErreur(null)
    try {
      const m = await action()
      setPhoto(m.photo ?? null)
      onPhotoChangee?.(m)
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "La photo n'a pas pu être enregistrée.")
    } finally {
      setEnvoiPhoto(false)
    }
  }

  return (
    <PanneauFormulaire
      ouvert={!!membre}
      onOuvertChange={(v) => !v && onFermer()}
      titre={membre ? nomComplet(membre) || membre.matricule : "Modifier le membre"}
      description={membre ? `Matricule ${membre.matricule} : il ne change pas.` : undefined}
      onSubmit={enregistrer}
      pied={
        <>
          <Bouton variante="discret" taille="sm" onClick={onFermer} disabled={envoi}>
            Annuler
          </Bouton>
          <Bouton type="submit" taille="sm" disabled={envoi}>
            {envoi ? "Enregistrement…" : "Enregistrer"}
          </Bouton>
        </>
      }
    >
      {erreur && <MessageErreur>{erreur}</MessageErreur>}
      {membre && (
        <ChoixPhoto
          nom={nomComplet(membre) || membre.matricule}
          photo={photo}
          enCours={envoiPhoto}
          desactive={envoi}
          onErreur={setErreur}
          onChoisir={(f) => changerPhoto(() => api.membres.changerPhoto(membre.id, f))}
          onRetirer={() => changerPhoto(() => api.membres.retirerPhoto(membre.id))}
        />
      )}
      <ChampsIdentite valeurs={valeurs} onChange={setValeurs} erreurs={erreurs} filieres={filieres} desactive={envoi} />

      <fieldset className="flex flex-col gap-3 rounded-[18px] border border-trait bg-white p-5">
        <legend className="float-left text-sm font-semibold text-encre">Rôles</legend>
        {rolesAffiches.length === 0 ? (
          <p className="text-sm text-gris">Aucun rôle.</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {rolesAffiches.map((r) => {
              const coche = rolesIds.includes(r.id)
              return (
                <li key={r.id} className="flex items-center gap-3 text-sm text-texte">
                  <Coche
                    coche={coche}
                    label={libelleRole(r.type)}
                    disabled={!rolesModifiables || envoi}
                    onChange={(v) => setRolesIds((ids) => (v ? [...ids, r.id] : ids.filter((id) => id !== r.id)))}
                  />
                  <span aria-hidden="true">{libelleRole(r.type)}</span>
                </li>
              )
            })}
          </ul>
        )}
        {!rolesModifiables && (
          <p className="text-[13px] text-gris">
            {systeme
              ? "Le rôle du compte System Admin n'est pas modifiable."
              : soiMeme
                ? "Vous ne pouvez pas modifier vos propres rôles."
                : "La permission « gérer les rôles » est nécessaire pour les modifier."}
          </p>
        )}
      </fieldset>

      <div className="flex items-center justify-between gap-4 rounded-[18px] border border-trait bg-white p-5">
        <span className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-encre">Compte actif</span>
          <span className="text-[13px] text-gris">
            {soiMeme ? "Vous ne pouvez pas désactiver votre propre compte." : "Un compte désactivé ne peut plus se connecter."}
          </span>
        </span>
        <Interrupteur actif={actif} onChange={setActif} label="Compte actif" disabled={soiMeme || envoi} />
      </div>

      {membre && onReinitialiser && !soiMeme && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-trait bg-white p-5">
          <span className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-encre">Mot de passe</span>
            <span className="text-[13px] text-gris">
              {membre.password_changed === false ? "Mot de passe provisoire, pas encore changé." : "Mot de passe personnel."}
            </span>
          </span>
          <Bouton variante="discret" taille="sm" onClick={() => onReinitialiser(membre)} disabled={envoi}>
            <KeyRound className="size-4" strokeWidth={1.9} aria-hidden="true" />
            Réinitialiser
          </Bouton>
        </div>
      )}
    </PanneauFormulaire>
  )
}
