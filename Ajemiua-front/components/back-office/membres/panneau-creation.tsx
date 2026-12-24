"use client"

import { api } from "@/lib/api"
import { useState } from "react"
import { Info } from "lucide-react"
import { Bouton, CLASSE_SAISIE, Champ, MessageErreur, PanneauFormulaire } from "@/components/back-office/ui"
import type { Role, User } from "@/types"
import { CarteIdentifiants } from "./carte-identifiants"
import { ChampsIdentite, IDENTITE_VIDE, verifierIdentite, type Identite } from "./champs-identite"
import { MOT_DE_PASSE_DEFAUT, libelleRole, nomComplet, rolesDe, tonRole, type MembreCree } from "./outils"

/** Création d'un compte ; affiche ensuite le matricule généré et le mot de passe de départ */
export function PanneauCreation({
  ouvert,
  onOuvertChange,
  filieres,
  roles,
  onCree,
}: {
  ouvert: boolean
  onOuvertChange: (v: boolean) => void
  filieres: string[]
  /** rôles attribuables ; vide si l'utilisateur n'a pas `roles:update` */
  roles: Role[]
  onCree: (membre: User) => void
}) {
  const [valeurs, setValeurs] = useState<Identite>(IDENTITE_VIDE)
  const [matricule, setMatricule] = useState("")
  const [roleId, setRoleId] = useState("")
  const [erreurs, setErreurs] = useState<Partial<Record<keyof Identite, string>>>({})
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [cree, setCree] = useState<MembreCree | null>(null)

  const rolesSupplementaires = roles.filter((r) => tonRole(r.type) !== "gris")

  const reinitialiser = () => {
    setValeurs(IDENTITE_VIDE)
    setMatricule("")
    setRoleId("")
    setErreurs({})
    setErreur(null)
    setCree(null)
  }

  const fermer = (v: boolean) => {
    onOuvertChange(v)
    if (!v) setTimeout(reinitialiser, 300)
  }

  const creer = async () => {
    const e = verifierIdentite(valeurs)
    setErreurs(e)
    if (Object.keys(e).length) return
    setEnvoi(true)
    setErreur(null)
    try {
      const resultat = (await api.membres.creer({
        nom: valeurs.nom.trim(),
        prenom: valeurs.prenom.trim(),
        telephone: valeurs.telephone.trim(),
        filiere: valeurs.filiere.trim(),
        niveau: valeurs.niveau || null,
        genre: valeurs.genre as "M" | "F",
        email: valeurs.email.trim() || null,
        ...(matricule.trim() ? { matricule: matricule.trim() } : {}),
      })) as MembreCree
      let membre = resultat.user
      if (roleId) {
        // Le rôle « étudiant » est donné à la création : on y ajoute le rôle choisi
        const ids = Array.from(new Set([...rolesDe(membre).map((r) => r.id), Number(roleId)]))
        try {
          membre = await api.membres.modifier(membre.id, { roles_ids: ids })
        } catch (err) {
          setErreur(`Compte créé, mais le rôle n'a pas pu être attribué : ${err instanceof Error ? err.message : "erreur"}`)
        }
      }
      setCree({ ...resultat, user: membre })
      onCree(membre)
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "Erreur lors de la création du compte.")
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <PanneauFormulaire
      ouvert={ouvert}
      onOuvertChange={fermer}
      titre="Nouveau membre"
      description="Le compte est prêt tout de suite : le membre se connecte avec son matricule."
      onSubmit={cree ? () => fermer(false) : creer}
      pied={
        cree ? (
          <>
            <Bouton variante="discret" taille="sm" onClick={reinitialiser}>
              Ajouter un autre membre
            </Bouton>
            <Bouton type="submit" taille="sm">
              Terminer
            </Bouton>
          </>
        ) : (
          <>
            <Bouton variante="discret" taille="sm" onClick={() => fermer(false)} disabled={envoi}>
              Annuler
            </Bouton>
            <Bouton type="submit" taille="sm" disabled={envoi}>
              {envoi ? "Création…" : "Créer le compte"}
            </Bouton>
          </>
        )
      }
    >
      {erreur && <MessageErreur>{erreur}</MessageErreur>}
      {cree ? (
        <CarteIdentifiants
          nom={nomComplet(cree.user)}
          matricule={cree.credentials.matricule}
          motDePasse={cree.credentials.password}
        />
      ) : (
        <>
          <ChampsIdentite valeurs={valeurs} onChange={setValeurs} erreurs={erreurs} filieres={filieres} desactive={envoi} />
          <Champ label="Matricule" aide="Facultatif : laissez vide pour le générer (AJM-IUA-26-0001…).">
            {(id) => (
              <input
                id={id}
                className={CLASSE_SAISIE}
                value={matricule}
                onChange={(e) => setMatricule(e.target.value.toUpperCase())}
                maxLength={15}
                autoComplete="off"
                disabled={envoi}
              />
            )}
          </Champ>
          {rolesSupplementaires.length > 0 && (
            <Champ label="Rôle" aide="Tout membre reçoit le rôle étudiant ; choisissez un rôle du bureau si besoin.">
              {(id) => (
                <select id={id} className={CLASSE_SAISIE} value={roleId} onChange={(e) => setRoleId(e.target.value)} disabled={envoi}>
                  <option value="">Étudiant seulement</option>
                  {rolesSupplementaires.map((r) => (
                    <option key={r.id} value={r.id}>
                      {libelleRole(r.type)}
                    </option>
                  ))}
                </select>
              )}
            </Champ>
          )}
          <p className="flex gap-3 rounded-2xl bg-bleu-pale px-4 py-3 text-sm leading-relaxed text-surtitre">
            <Info className="mt-0.5 size-[18px] flex-none" strokeWidth={1.9} aria-hidden="true" />
            <span>
              Mot de passe de départ : <b>{MOT_DE_PASSE_DEFAUT}</b>, à changer à la première connexion. Le matricule
              s&apos;affiche après la création.
            </span>
          </p>
        </>
      )}
    </PanneauFormulaire>
  )
}
