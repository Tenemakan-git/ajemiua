"use client"

import { useEffect, useState } from "react"
import { Bouton, CLASSE_SAISIE, Champ, PanneauFormulaire } from "@/components/back-office/ui"
import { useToast } from "@/hooks/use-toast"
import { RolesService } from "@/lib/api/roles"
import type { Role } from "@/types"

/** Création (role absent) ou renommage d'un rôle */
export function FormulaireRole({
  ouvert,
  onOuvertChange,
  role,
  onEnregistre,
}: {
  ouvert: boolean
  onOuvertChange: (v: boolean) => void
  role: Role | null
  onEnregistre: (role: Role) => void
}) {
  const { toast } = useToast()
  const [nom, setNom] = useState("")
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)

  useEffect(() => {
    if (!ouvert) return
    setNom(role?.type ?? "")
    setErreur(null)
  }, [ouvert, role])

  async function enregistrer() {
    const type = nom.trim()
    if (!type) {
      setErreur("Indiquez le nom du rôle.")
      return
    }
    setEnvoi(true)
    try {
      const enregistre = role ? await RolesService.renommer(role.id, type) : await RolesService.creer(type)
      toast({ title: role ? "Rôle renommé" : "Rôle créé", description: `« ${enregistre.type} »` })
      onOuvertChange(false)
      onEnregistre(enregistre)
    } catch (e) {
      setErreur((e as Error).message)
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <PanneauFormulaire
      ouvert={ouvert}
      onOuvertChange={onOuvertChange}
      titre={role ? "Renommer le rôle" : "Nouveau rôle"}
      description={
        role ? undefined : "Le rôle est créé sans permission : cochez ensuite ce qu'il peut faire, puis ajoutez des personnes."
      }
      onSubmit={enregistrer}
      pied={
        <>
          <Bouton variante="discret" taille="sm" onClick={() => onOuvertChange(false)}>
            Annuler
          </Bouton>
          <Bouton type="submit" taille="sm" disabled={envoi}>
            {envoi ? "Enregistrement…" : role ? "Renommer" : "Créer le rôle"}
          </Bouton>
        </>
      }
    >
      <Champ label="Nom du rôle" requis erreur={erreur} aide="20 caractères au plus, par exemple « trésorier ».">
        {(id) => (
          <input
            id={id}
            value={nom}
            maxLength={20}
            autoFocus
            onChange={(e) => setNom(e.target.value)}
            className={CLASSE_SAISIE}
          />
        )}
      </Champ>
    </PanneauFormulaire>
  )
}
