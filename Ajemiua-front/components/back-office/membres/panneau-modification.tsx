"use client"

import { useEffect, useState } from "react"
import { Bouton, Coche, Interrupteur, MessageErreur, PanneauFormulaire } from "@/components/back-office/ui"
import { AdminService } from "@/lib/api/admin"
import type { Role, User } from "@/types"
import { ChampsIdentite, IDENTITE_VIDE, verifierIdentite, type Identite } from "./champs-identite"
import { MATRICULE_SYSTEME, libelleRole, nomComplet, rolesDe } from "./outils"

/** Modification d'un membre : identité, rôles (avec `roles:update`) et activation du compte */
export function PanneauModification({
  membre,
  onFermer,
  filieres,
  roles,
  peutGererRoles,
  idConnecte,
  onEnregistre,
}: {
  membre: User | null
  onFermer: () => void
  filieres: string[]
  roles: Role[]
  peutGererRoles: boolean
  idConnecte?: number
  onEnregistre: (membre: User) => void
}) {
  const [valeurs, setValeurs] = useState<Identite>(IDENTITE_VIDE)
  const [rolesIds, setRolesIds] = useState<number[]>([])
  const [actif, setActif] = useState(true)
  const [erreurs, setErreurs] = useState<Partial<Record<keyof Identite, string>>>({})
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)

  useEffect(() => {
    if (!membre) return
    setValeurs({
      nom: membre.nom ?? "",
      prenom: membre.prenom ?? "",
      telephone: membre.telephone ?? "",
      filiere: membre.filiere ?? "",
      genre: membre.genre ?? "",
    })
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
    const payload: Parameters<typeof AdminService.updateUser>[1] = {
      nom: valeurs.nom.trim(),
      prenom: valeurs.prenom.trim(),
      telephone: valeurs.telephone.trim(),
      filiere: valeurs.filiere.trim(),
      genre: valeurs.genre,
    }
    const avant = rolesDe(membre, roles).map((r) => r.id).sort().join(",")
    if (rolesModifiables && [...rolesIds].sort().join(",") !== avant) payload.roles_ids = rolesIds
    if (!soiMeme && actif !== membre.is_member) payload.is_member = actif
    setEnvoi(true)
    setErreur(null)
    try {
      onEnregistre(await AdminService.updateUser(membre.id, payload))
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "Erreur lors de la modification.")
    } finally {
      setEnvoi(false)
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
    </PanneauFormulaire>
  )
}
