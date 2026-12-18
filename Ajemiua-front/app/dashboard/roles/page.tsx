"use client"

import { useEffect, useMemo, useState } from "react"
import { Lock, ShieldCheck } from "lucide-react"
import { PageBureau } from "@/components/back-office/coque-bureau"
import { FormulaireRole } from "@/components/back-office/roles/formulaire-role"
import { ListeRoles, nomRole } from "@/components/back-office/roles/liste-roles"
import { MatricePermissions } from "@/components/back-office/roles/matrice-permissions"
import { estAdmin } from "@/components/back-office/roles/modules"
import { TitulairesRole } from "@/components/back-office/roles/titulaires-role"
import { Carte, MessageErreur, Squelette, Vide } from "@/components/back-office/ui"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useAuth } from "@/contexts/AuthContext"
import { useChargement } from "@/hooks/use-chargement"
import { usePermissions } from "@/hooks/use-permissions"
import { useToast } from "@/hooks/use-toast"
import { AdminService } from "@/lib/api/admin"
import { DataService } from "@/lib/api/data"
import { PermissionsService } from "@/lib/api/permissions"
import { RolesService } from "@/lib/api/roles"
import type { Permission, Role, RolePermission, User, UserRole } from "@/types"

interface Donnees {
  roles: Role[]
  liens: UserRole[]
  permissions: Permission[]
  attributions: RolePermission[]
  utilisateurs: User[] | null
}

const VIDE: Donnees = { roles: [], liens: [], permissions: [], attributions: [], utilisateurs: null }

export default function PageRoles() {
  const { user } = useAuth()
  const { can, refresh } = usePermissions()
  const { toast } = useToast()
  const lireRoles = can("roles:read")
  const lirePermissions = can("permissions:read")
  const lireMembres = can("members:read")
  const peutCreer = can("roles:create")
  const peutModifier = can("roles:update")
  const peutSupprimer = can("roles:delete")

  const { donnees, setDonnees, chargement, erreur, recharger } = useChargement<Donnees>(
    async () => {
      if (!lireRoles) return VIDE
      const [roles, liens, permissions, attributions, utilisateurs] = await Promise.all([
        DataService.getRoles(),
        DataService.getUserRoles(),
        lirePermissions ? PermissionsService.getPermissions() : Promise.resolve([]),
        PermissionsService.getRolePermissions(),
        lireMembres ? AdminService.getAllUsers().catch(() => null) : Promise.resolve(null),
      ])
      return { roles, liens, permissions, attributions, utilisateurs }
    },
    VIDE,
    [lireRoles, lirePermissions, lireMembres],
  )
  const { roles, liens, permissions, attributions, utilisateurs } = donnees

  const [choisi, setChoisi] = useState<number | null>(null)
  const [coches, setCoches] = useState<Set<number> | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [panneau, setPanneau] = useState<"nouveau" | "renommer" | null>(null)
  const [aSupprimer, setASupprimer] = useState<Role | null>(null)
  const [suppression, setSuppression] = useState(false)
  const [roleEnAttente, setRoleEnAttente] = useState<number | null>(null)

  // Rôle affiché par défaut : le premier modifiable (le rôle admin est verrouillé)
  useEffect(() => {
    if (chargement || roles.some((r) => r.id === choisi)) return
    setChoisi((roles.find((r) => !estAdmin(r.type)) ?? roles[0])?.id ?? null)
  }, [chargement, roles, choisi])

  const role = roles.find((r) => r.id === choisi) ?? null
  const admin = estAdmin(role?.type)

  const nombres = useMemo(() => {
    const m = new Map<number, number>()
    for (const l of liens) m.set(l.role, (m.get(l.role) ?? 0) + 1)
    return m
  }, [liens])

  /** permission → id de l'attribution, pour le rôle affiché */
  const actuelles = useMemo(
    () => new Map(attributions.filter((a) => a.role === choisi).map((a) => [a.permission, a.id])),
    [attributions, choisi],
  )
  const cochees = coches ?? new Set(actuelles.keys())
  const ajouts = [...cochees].filter((id) => !actuelles.has(id))
  const retraits = [...actuelles.keys()].filter((id) => !cochees.has(id))
  const changements = coches ? ajouts.length + retraits.length : 0

  function choisir(id: number) {
    if (id === choisi) return
    if (changements > 0) setRoleEnAttente(id)
    else {
      setChoisi(id)
      setCoches(null)
    }
  }

  function basculer(permission: number) {
    const suivant = new Set(cochees)
    if (suivant.has(permission)) suivant.delete(permission)
    else suivant.add(permission)
    setCoches(suivant)
  }

  async function enregistrerPermissions() {
    if (!role) return
    setEnvoi(true)
    try {
      for (const permission of ajouts) {
        const cree = await PermissionsService.assignPermissionToRole(role.id, permission)
        setDonnees((d) => ({ ...d, attributions: [...d.attributions, cree] }))
      }
      for (const permission of retraits) {
        const lien = actuelles.get(permission)
        if (lien === undefined) continue
        await PermissionsService.removeRolePermission(lien)
        setDonnees((d) => ({ ...d, attributions: d.attributions.filter((a) => a.id !== lien) }))
      }
      setCoches(null)
      toast({ title: "Permissions enregistrées", description: `Rôle « ${nomRole(role.type)} »` })
      // Si l'on a modifié l'un de ses propres rôles, le menu doit suivre
      refresh()
    } catch (e) {
      toast({ title: "Enregistrement interrompu", description: (e as Error).message, variant: "destructive" })
    } finally {
      setEnvoi(false)
    }
  }

  async function supprimerRole() {
    if (!aSupprimer) return
    setSuppression(true)
    try {
      await RolesService.supprimer(aSupprimer.id)
      toast({ title: "Rôle supprimé", description: `« ${nomRole(aSupprimer.type)} »` })
      setASupprimer(null)
      setChoisi(null)
      setCoches(null)
      await recharger()
      refresh()
    } catch (e) {
      toast({ title: "Suppression impossible", description: (e as Error).message, variant: "destructive" })
    } finally {
      setSuppression(false)
    }
  }

  async function ajouterTitulaire(u: User) {
    if (!role) return
    try {
      const lien = await RolesService.attribuer(u.id, role.id)
      setDonnees((d) => ({ ...d, liens: [...d.liens, lien] }))
      toast({ title: "Rôle attribué", description: `${u.prenom} ${u.nom} est maintenant « ${nomRole(role.type)} ».` })
    } catch (e) {
      toast({ title: "Attribution impossible", description: (e as Error).message, variant: "destructive" })
    }
  }

  async function retirerTitulaire(lien: UserRole, u?: User) {
    if (!role) return
    try {
      await RolesService.retirer(lien.id)
      setDonnees((d) => ({ ...d, liens: d.liens.filter((l) => l.id !== lien.id) }))
      toast({ title: "Rôle retiré", description: u ? `${u.prenom} ${u.nom}` : undefined })
    } catch (e) {
      toast({ title: "Retrait impossible", description: (e as Error).message, variant: "destructive" })
    }
  }

  const contenu = !lireRoles ? (
    <Vide icone={Lock} titre="Accès refusé" texte="Vous n'avez pas la permission de consulter les rôles." />
  ) : erreur ? (
    <MessageErreur onReessayer={recharger}>{erreur}</MessageErreur>
  ) : chargement ? (
    <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
      <Squelette lignes={6} />
      <Squelette lignes={8} />
    </div>
  ) : roles.length === 0 ? (
    <Vide icone={ShieldCheck} titre="Aucun rôle" />
  ) : (
    <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
      <ListeRoles
        roles={roles}
        nombres={nombres}
        choisi={choisi}
        onChoisir={choisir}
        onNouveau={peutCreer ? () => setPanneau("nouveau") : undefined}
      />

      {role && (
        <Carte className="overflow-hidden">
          <div className="flex flex-col gap-4 px-5 pb-5 pt-6 sm:px-[26px]">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <h2 className="font-serif text-[28px] font-medium leading-tight text-encre">{nomRole(role.type)}</h2>
              {admin ? (
                <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-gris">
                  <Lock className="size-4" strokeWidth={1.9} aria-hidden="true" />
                  Rôle protégé
                </span>
              ) : (
                <span className="flex gap-1">
                  {peutModifier && (
                    <button
                      type="button"
                      onClick={() => setPanneau("renommer")}
                      className="min-h-10 rounded-full px-3 text-[13px] font-semibold text-gris hover:text-vert"
                    >
                      Renommer
                    </button>
                  )}
                  {peutSupprimer && (
                    <button
                      type="button"
                      onClick={() => setASupprimer(role)}
                      className="min-h-10 rounded-full px-3 text-[13px] font-semibold text-[#9A2D1F] hover:underline"
                    >
                      Supprimer
                    </button>
                  )}
                </span>
              )}
            </div>
            {admin && (
              <p className="-mt-2 text-sm text-gris">
                Le rôle admin a toutes les permissions. Il ne peut être ni renommé, ni supprimé, et ses permissions ne
                peuvent pas être retirées.
              </p>
            )}
            <TitulairesRole
              nomDuRole={nomRole(role.type)}
              liens={liens.filter((l) => l.role === role.id)}
              utilisateurs={utilisateurs}
              moi={user?.id}
              modifiable={peutModifier && lireMembres}
              onAjouter={ajouterTitulaire}
              onRetirer={retirerTitulaire}
            />
          </div>

          {lirePermissions ? (
            <MatricePermissions
              permissions={permissions}
              coches={cochees}
              onBasculer={basculer}
              verrouillee={admin || !peutModifier}
              changements={changements}
              envoi={envoi}
              onAnnuler={() => setCoches(null)}
              onEnregistrer={enregistrerPermissions}
            />
          ) : (
            <p className="border-t border-trait px-5 py-5 text-sm text-gris sm:px-[26px]">
              La liste des permissions demande la permission « Permissions — Lire ».
            </p>
          )}
        </Carte>
      )}
    </div>
  )

  return (
    <PageBureau
      surtitre="Réglages"
      titre="Rôles et permissions"
      sousTitre="Choisissez ce que chaque rôle du bureau peut faire sur le site."
    >
      {contenu}

      <FormulaireRole
        ouvert={panneau !== null}
        onOuvertChange={(o) => !o && setPanneau(null)}
        role={panneau === "renommer" ? role : null}
        onEnregistre={async (r) => {
          await recharger()
          setChoisi(r.id)
          setCoches(null)
        }}
      />

      <ConfirmDialog
        open={!!aSupprimer}
        onOpenChange={(o) => !o && setASupprimer(null)}
        title={`Supprimer le rôle « ${aSupprimer ? nomRole(aSupprimer.type) : ""} » ?`}
        description={
          aSupprimer
            ? `${(nombres.get(aSupprimer.id) ?? 0).toLocaleString("fr-FR")} personne(s) perdront ce rôle et ses permissions. Cette action est définitive.`
            : undefined
        }
        confirmText="Supprimer"
        confirmClassName="bg-[#9A2D1F] text-white hover:bg-[#7A2418]"
        isLoading={suppression}
        onConfirm={supprimerRole}
      />

      <ConfirmDialog
        open={roleEnAttente !== null}
        onOpenChange={(o) => !o && setRoleEnAttente(null)}
        title="Abandonner les changements ?"
        description={`${changements} changement${changements > 1 ? "s" : ""} de permissions ne ${changements > 1 ? "sont" : "est"} pas enregistré${changements > 1 ? "s" : ""}.`}
        cancelText="Continuer à modifier"
        confirmText="Abandonner"
        onConfirm={() => {
          setChoisi(roleEnAttente)
          setCoches(null)
          setRoleEnAttente(null)
        }}
      />
    </PageBureau>
  )
}
