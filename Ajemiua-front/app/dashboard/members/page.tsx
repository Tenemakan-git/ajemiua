"use client"

import { api } from "@/lib/api"
import { Suspense, useEffect, useMemo, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ChevronLeft, ChevronRight, Download, FileSpreadsheet, Lock, Plus, Users } from "lucide-react"
import { PageBureau } from "@/components/back-office/coque-bureau"
import {
  Bouton,
  BoutonIcone,
  CLASSE_SAISIE,
  Coche,
  MessageErreur,
  Onglets,
  Recherche,
  Squelette,
  Tableau,
  Vide,
  type Colonne,
} from "@/components/back-office/ui"
import { ActionsMembre } from "@/components/back-office/membres/actions-membre"
import { DemandesAdhesion } from "@/components/back-office/membres/demandes-adhesion"
import { CelluleMembre, RolesMembre, StatutCompte, StatutMotDePasse } from "@/components/back-office/membres/cellule-membre"
import { exporterMembresPdf, libelleRole, MATRICULE_SYSTEME, nomComplet, rolesDe } from "@/components/back-office/membres/outils"
import { PanneauCreation } from "@/components/back-office/membres/panneau-creation"
import { PanneauImport } from "@/components/back-office/membres/panneau-import"
import { PanneauModification } from "@/components/back-office/membres/panneau-modification"
import { ReinitialisationMotDePasse } from "@/components/back-office/membres/reinitialisation-mot-de-passe"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useAuth } from "@/contexts/AuthContext"
import { useChargement } from "@/hooks/use-chargement"
import { usePermissions } from "@/hooks/use-permissions"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"
import type { DemandeAdhesion, Role, User } from "@/types"

type Filtre = "tous" | "actifs" | "desactives" | "mdp"

const FILTRES: Record<Filtre, (u: User) => boolean> = {
  tous: () => true,
  actifs: (u) => u.is_member,
  desactives: (u) => !u.is_member,
  mdp: (u) => !u.password_changed,
}

const PAR_PAGE = 20
const CLASSE_FILTRE = cn(CLASSE_SAISIE, "min-h-11 w-full rounded-full text-sm sm:w-auto")
const sansAccents = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

function PageMembres() {
  const { user } = useAuth()
  const { can } = usePermissions()
  const { toast } = useToast()
  const router = useRouter()
  const chemin = usePathname()
  const parametres = useSearchParams()

  const peutLire = can("members:read")
  const peutCreer = can("members:create")
  const peutModifier = can("members:update")
  const peutSupprimer = can("members:delete")
  const peutGererRoles = can("roles:update")

  const membres = useChargement<User[]>(() => (peutLire ? api.membres.lister() : Promise.resolve([])), [], [peutLire])
  const demandes = useChargement<DemandeAdhesion[]>(() => (peutLire ? api.adhesions.lister() : Promise.resolve([])), [], [peutLire])
  const listeRoles = useChargement<Role[]>(
    () => (can("roles:read") ? api.roles.lister() : Promise.resolve([])),
    [],
    [can("roles:read")],
  )

  const [filtre, setFiltre] = useState<Filtre>("tous")
  const [vueDemandes, setVueDemandes] = useState(false)
  const [recherche, setRecherche] = useState("")
  const [filiere, setFiliere] = useState("")
  const [roleFiltre, setRoleFiltre] = useState("")
  const [page, setPage] = useState(1)
  const [selection, setSelection] = useState<number[]>([])
  const [actionGroupee, setActionGroupee] = useState(false)

  const [creation, setCreation] = useState(false)
  const [importation, setImportation] = useState(false)
  const [enEdition, setEnEdition] = useState<User | null>(null)
  const [aReinitialiser, setAReinitialiser] = useState<User | null>(null)
  const [aSupprimer, setASupprimer] = useState<User | null>(null)
  const [suppression, setSuppression] = useState(false)
  const [exportEnCours, setExportEnCours] = useState(false)

  // Raccourcis du tableau de bord : ?nouveau=1, ?import=1 et ?demandes=1
  useEffect(() => {
    const nouveau = parametres.get("nouveau") === "1"
    const importer = parametres.get("import") === "1"
    const versDemandes = parametres.get("demandes") === "1"
    if (!nouveau && !importer && !versDemandes) return
    if (versDemandes) setVueDemandes(true)
    if (peutCreer) {
      if (nouveau) setCreation(true)
      else if (importer) setImportation(true)
    }
    router.replace(chemin, { scroll: false })
  }, [parametres, peutCreer, router, chemin])

  const tous = membres.donnees

  /** Tous les rôles connus : ceux de l'API, sinon ceux portés par les membres */
  const roles = useMemo(() => {
    if (listeRoles.donnees.length) return listeRoles.donnees
    const vus = new Map<number, Role>()
    for (const u of tous) for (const r of rolesDe(u)) vus.set(r.id, r)
    return [...vus.values()].sort((a, b) => a.type.localeCompare(b.type, "fr"))
  }, [listeRoles.donnees, tous])

  const filieres = useMemo(
    () => [...new Set(tous.map((u) => (u.filiere ?? "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr")),
    [tous],
  )

  const nombres = useMemo(
    () => Object.fromEntries((Object.keys(FILTRES) as Filtre[]).map((f) => [f, tous.filter(FILTRES[f]).length])) as Record<Filtre, number>,
    [tous],
  )

  const affiches = useMemo(() => {
    const q = sansAccents(recherche.trim())
    const chiffres = recherche.replace(/\D/g, "")
    return tous.filter((u) => {
      if (!FILTRES[filtre](u)) return false
      if (filiere && (u.filiere ?? "").trim() !== filiere) return false
      if (roleFiltre && !rolesDe(u, roles).some((r) => String(r.id) === roleFiltre)) return false
      if (!q) return true
      return (
        sansAccents(`${u.prenom} ${u.nom} ${u.nom} ${u.prenom}`).includes(q) ||
        sansAccents(u.matricule ?? "").includes(q) ||
        (!!chiffres && (u.telephone ?? "").replace(/\D/g, "").includes(chiffres))
      )
    })
  }, [tous, filtre, filiere, roleFiltre, recherche, roles])

  useEffect(() => setPage(1), [filtre, filiere, roleFiltre, recherche])
  useEffect(() => setSelection((s) => s.filter((id) => tous.some((u) => u.id === id))), [tous])

  const pages = Math.max(1, Math.ceil(affiches.length / PAR_PAGE))
  const pageCourante = Math.min(page, pages)
  const visibles = affiches.slice((pageCourante - 1) * PAR_PAGE, pageCourante * PAR_PAGE)

  const remplacer = (m: User) => membres.setDonnees((liste) => liste.map((u) => (u.id === m.id ? m : u)))
  const estProtege = (u: User) => u.id === user?.id || u.matricule === MATRICULE_SYSTEME

  /* ---------------------------------------------------------------- actions */

  const basculer = async (cibles: User[], actif: boolean) => {
    const aTraiter = cibles.filter((u) => u.id !== user?.id && u.is_member !== actif)
    if (!aTraiter.length) return
    setActionGroupee(true)
    const resultats = await Promise.allSettled(aTraiter.map((u) => api.membres.modifier(u.id, { is_member: actif })))
    const ok = resultats.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []))
    const echecs = resultats.filter((r): r is PromiseRejectedResult => r.status === "rejected")
    membres.setDonnees((liste) => liste.map((u) => ok.find((m) => m.id === u.id) ?? u))
    setActionGroupee(false)
    setSelection([])
    if (ok.length) {
      toast({
        title: actif ? "Compte réactivé" : "Compte désactivé",
        description:
          ok.length === 1
            ? `${nomComplet(ok[0])} ${actif ? "peut de nouveau se connecter" : "ne peut plus se connecter"}.`
            : `${ok.length} comptes ${actif ? "réactivés" : "désactivés"}.`,
      })
    }
    if (echecs.length) {
      toast({
        title: "Certains comptes n'ont pas été modifiés",
        description: echecs[0].reason instanceof Error ? echecs[0].reason.message : "Erreur lors de la modification.",
        variant: "destructive",
      })
    }
  }

  /** « Changer le rôle » : la sélection reçoit ce rôle seul (ses autres rôles sont retirés) */
  const changerRoleGroupe = async (cibles: User[], roleId: number) => {
    const role = roles.find((r) => r.id === roleId)
    const aTraiter = cibles.filter((u) => !estProtege(u))
    if (!role || !aTraiter.length) return
    if (
      !window.confirm(
        `Donner le rôle « ${libelleRole(role.type)} » à ${aTraiter.length} membre${aTraiter.length > 1 ? "s" : ""} ? Leurs autres rôles seront retirés.`,
      )
    )
      return
    setActionGroupee(true)
    const resultats = await Promise.allSettled(aTraiter.map((u) => api.membres.modifier(u.id, { roles_ids: [roleId] })))
    const echecs = resultats.filter((r): r is PromiseRejectedResult => r.status === "rejected")
    setActionGroupee(false)
    setSelection([])
    membres.recharger()
    const ok = aTraiter.length - echecs.length
    if (ok) toast({ title: ok === 1 ? "Rôle modifié" : `Rôle modifié pour ${ok} membres` })
    if (echecs.length)
      toast({
        title: "Certains rôles n'ont pas été modifiés",
        description: echecs[0].reason instanceof Error ? echecs[0].reason.message : "Erreur lors de la modification.",
        variant: "destructive",
      })
  }

  /** Réinitialisation groupée : chaque compte reçoit le mot de passe de départ, à changer à la connexion */
  const reinitialiserGroupe = async (cibles: User[]) => {
    const aTraiter = cibles.filter((u) => u.id !== user?.id)
    if (!aTraiter.length) return
    if (!window.confirm(`Réinitialiser le mot de passe de ${aTraiter.length} compte${aTraiter.length > 1 ? "s" : ""} ?`)) return
    setActionGroupee(true)
    const resultats = await Promise.allSettled(aTraiter.map((u) => api.membres.reinitialiserMotDePasse(u.id)))
    const ok = aTraiter.filter((_, i) => resultats[i].status === "fulfilled")
    const premier = resultats.find((r) => r.status === "fulfilled") as
      | PromiseFulfilledResult<Awaited<ReturnType<typeof api.membres.reinitialiserMotDePasse>>>
      | undefined
    const echecs = resultats.filter((r): r is PromiseRejectedResult => r.status === "rejected")
    membres.setDonnees((liste) => liste.map((u) => (ok.some((m) => m.id === u.id) ? { ...u, password_changed: false } : u)))
    setActionGroupee(false)
    setSelection([])
    if (ok.length && premier) {
      toast({
        title: ok.length === 1 ? "Mot de passe réinitialisé" : `${ok.length} mots de passe réinitialisés`,
        description: `Mot de passe de départ : ${premier.value.credentials.password}. Il faudra le changer à la connexion.`,
      })
    }
    if (echecs.length) {
      toast({
        title: "Certains mots de passe n'ont pas été réinitialisés",
        description: echecs[0].reason instanceof Error ? echecs[0].reason.message : "Erreur lors de la réinitialisation.",
        variant: "destructive",
      })
    }
  }

  const supprimer = async () => {
    if (!aSupprimer) return
    setSuppression(true)
    try {
      await api.membres.supprimer(aSupprimer.id)
      membres.setDonnees((liste) => liste.filter((u) => u.id !== aSupprimer.id))
      toast({ title: "Membre supprimé", description: `Le compte de ${nomComplet(aSupprimer)} a été supprimé.` })
      setASupprimer(null)
    } catch (err) {
      toast({
        title: "Suppression impossible",
        description: err instanceof Error ? err.message : "Erreur lors de la suppression.",
        variant: "destructive",
      })
    } finally {
      setSuppression(false)
    }
  }

  const exporter = async () => {
    setExportEnCours(true)
    try {
      const libelle = { tous: "Membres", actifs: "Membres actifs", desactives: "Comptes désactivés", mdp: "Mot de passe à changer" }[filtre]
      await exporterMembresPdf(affiches, libelle)
    } catch (err) {
      toast({
        title: "PDF non généré",
        description: err instanceof Error ? err.message : "Impossible de générer le PDF.",
        variant: "destructive",
      })
    } finally {
      setExportEnCours(false)
    }
  }

  /* ---------------------------------------------------------------- tableau */

  const selectionnables = peutModifier ? visibles.filter((u) => u.id !== user?.id) : []
  const toutCoche = selectionnables.length > 0 && selectionnables.every((u) => selection.includes(u.id))
  const choisis = tous.filter((u) => selection.includes(u.id))

  const colonnes: Colonne<User>[] = [
    ...(peutModifier
      ? [
          {
            cle: "selection",
            className: "w-12 pr-0",
            titre: (
              <Coche
                coche={toutCoche}
                label="Tout sélectionner sur cette page"
                disabled={!selectionnables.length}
                onChange={(v) =>
                  setSelection((s) =>
                    v
                      ? [...new Set([...s, ...selectionnables.map((u) => u.id)])]
                      : s.filter((id) => !selectionnables.some((u) => u.id === id)),
                  )
                }
              />
            ),
            rendu: (u: User) =>
              u.id === user?.id ? null : (
                <Coche
                  coche={selection.includes(u.id)}
                  label={`Sélectionner ${nomComplet(u) || u.matricule}`}
                  onChange={(v) => setSelection((s) => (v ? [...s, u.id] : s.filter((id) => id !== u.id)))}
                />
              ),
          } satisfies Colonne<User>,
        ]
      : []),
    { cle: "membre", titre: "Membre", rendu: (u) => <CelluleMembre membre={u} />, className: "min-w-[230px]" },
    {
      cle: "telephone",
      titre: "Téléphone",
      rendu: (u) => <span className="whitespace-nowrap tabular-nums">{u.telephone || "—"}</span>,
    },
    { cle: "role", titre: "Rôle", rendu: (u) => <RolesMembre membre={u} roles={roles} /> },
    { cle: "compte", titre: "Compte", rendu: (u) => <StatutCompte actif={u.is_member} /> },
    { cle: "mdp", titre: "Mot de passe", rendu: (u) => <StatutMotDePasse change={u.password_changed} /> },
    {
      cle: "actions",
      titre: <span className="sr-only">Actions</span>,
      className: "w-16 text-right",
      rendu: (u) => (
        <ActionsMembre
          membre={u}
          onModifier={peutModifier ? () => setEnEdition(u) : undefined}
          onBasculer={peutModifier && u.id !== user?.id ? () => basculer([u], !u.is_member) : undefined}
          onReinitialiser={peutModifier && u.id !== user?.id ? () => setAReinitialiser(u) : undefined}
          onSupprimer={peutSupprimer && !estProtege(u) ? () => setASupprimer(u) : undefined}
        />
      ),
    },
  ]

  if (!peutLire) {
    return (
      <PageBureau surtitre="Communauté" titre="Membres">
        <Vide icone={Lock} titre="Accès refusé" texte="Vous n'avez pas la permission de consulter les membres." />
      </PageBureau>
    )
  }

  const filtresActifs = !!(recherche || filiere || roleFiltre || filtre !== "tous")

  return (
    <PageBureau
      surtitre="Communauté"
      titre="Membres"
      sousTitre="Crée les comptes ici, ou valide les demandes d'adhésion. Chaque membre se connecte avec son matricule."
      actions={
        <>
          <Bouton variante="discret" taille="sm" onClick={exporter} disabled={exportEnCours || !affiches.length}>
            <Download className="size-[17px]" strokeWidth={1.9} aria-hidden="true" />
            {exportEnCours ? "Export…" : "Exporter en PDF"}
          </Bouton>
          {peutCreer && (
            <>
              <Bouton variante="discret" taille="sm" onClick={() => setImportation(true)}>
                <FileSpreadsheet className="size-[17px]" strokeWidth={1.9} aria-hidden="true" />
                Importer
              </Bouton>
              <Bouton taille="sm" onClick={() => setCreation(true)}>
                <Plus className="size-[17px]" strokeWidth={2} aria-hidden="true" />
                Ajouter un membre
              </Bouton>
            </>
          )}
        </>
      }
    >
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <Onglets
            label="Filtrer les membres"
            actif={vueDemandes ? "demandes" : filtre}
            onChange={(cle: Filtre | "demandes") => {
              setVueDemandes(cle === "demandes")
              if (cle !== "demandes") setFiltre(cle)
              setSelection([])
            }}
            onglets={[
              { cle: "tous", label: "Tous", nombre: nombres.tous },
              { cle: "actifs", label: "Actifs", nombre: nombres.actifs },
              { cle: "desactives", label: "Désactivés", nombre: nombres.desactives },
              { cle: "mdp", label: "Mot de passe à changer", nombre: nombres.mdp },
              { cle: "demandes", label: "Demandes d'adhésion", nombre: demandes.donnees.filter((d) => d.statut === "en_attente").length },
            ]}
          />
          <div className={cn("flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center", vueDemandes && "hidden")}>
            <Recherche
              valeur={recherche}
              onChange={setRecherche}
              label="Rechercher un membre"
              placeholder="Nom, matricule, téléphone"
              className="sm:w-[260px]"
            />
            <select aria-label="Filière" className={CLASSE_FILTRE} value={filiere} onChange={(e) => setFiliere(e.target.value)}>
              <option value="">Toutes les filières</option>
              {filieres.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <select aria-label="Rôle" className={CLASSE_FILTRE} value={roleFiltre} onChange={(e) => setRoleFiltre(e.target.value)}>
              <option value="">Tous les rôles</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.type.charAt(0).toUpperCase() + r.type.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selection.length > 0 && (
          <div
            role="region"
            aria-label="Actions sur la sélection"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-vert-nuit px-5 py-3 text-sm font-semibold text-white"
          >
            <span>
              {selection.length} membre{selection.length > 1 ? "s" : ""} sélectionné{selection.length > 1 ? "s" : ""}
            </span>
            <span className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={actionGroupee}
                onClick={() => reinitialiserGroupe(choisis)}
                className="min-h-10 rounded-full bg-white/10 px-4 font-bold hover:bg-white/20 disabled:opacity-60"
              >
                Réinitialiser le mot de passe
              </button>
              {peutGererRoles && roles.length > 0 && (
                <label className="relative inline-flex">
                  <span className="sr-only">Changer le rôle des membres sélectionnés</span>
                  <select
                    value=""
                    disabled={actionGroupee}
                    onChange={(e) => e.target.value && changerRoleGroupe(choisis, Number(e.target.value))}
                    className="min-h-10 cursor-pointer appearance-none rounded-full bg-white/10 px-4 font-bold text-white hover:bg-white/20 disabled:opacity-60 [&>option]:text-encre"
                  >
                    <option value="">Changer le rôle…</option>
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {libelleRole(r.type)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {choisis.some((u) => u.is_member) && (
                <button
                  type="button"
                  disabled={actionGroupee}
                  onClick={() => basculer(choisis, false)}
                  className="min-h-10 rounded-full bg-white/10 px-4 font-bold hover:bg-white/20 disabled:opacity-60"
                >
                  Désactiver
                </button>
              )}
              {choisis.some((u) => !u.is_member) && (
                <button
                  type="button"
                  disabled={actionGroupee}
                  onClick={() => basculer(choisis, true)}
                  className="min-h-10 rounded-full bg-white/10 px-4 font-bold hover:bg-white/20 disabled:opacity-60"
                >
                  Réactiver
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelection([])}
                className="min-h-10 rounded-full px-4 font-bold text-white/80 hover:text-white"
              >
                Annuler
              </button>
            </span>
          </div>
        )}

        {vueDemandes ? (
          <DemandesAdhesion etat={demandes} peutTraiter={peutCreer} onMembreCree={membres.recharger} />
        ) : membres.erreur ? (
          <MessageErreur onReessayer={membres.recharger}>{membres.erreur}</MessageErreur>
        ) : membres.chargement ? (
          <Squelette lignes={6} />
        ) : (
          <>
            <Tableau
              colonnes={colonnes}
              lignes={visibles}
              cle={(u) => u.id}
              largeurMin={peutModifier ? 900 : 860}
              vide={
                <Vide
                  icone={Users}
                  titre={filtresActifs ? "Aucun membre ne correspond" : "Aucun membre pour le moment"}
                  texte={
                    filtresActifs
                      ? "Modifiez la recherche ou les filtres."
                      : "Créez un premier compte ou importez une liste Excel."
                  }
                  action={
                    filtresActifs ? (
                      <Bouton
                        variante="discret"
                        taille="sm"
                        onClick={() => {
                          setRecherche("")
                          setFiliere("")
                          setRoleFiltre("")
                          setFiltre("tous")
                        }}
                      >
                        Effacer les filtres
                      </Bouton>
                    ) : peutCreer ? (
                      <Bouton taille="sm" onClick={() => setCreation(true)}>
                        Ajouter un membre
                      </Bouton>
                    ) : undefined
                  }
                />
              }
            />
            {affiches.length > 0 && (
              <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 text-sm text-gris">
                <span aria-live="polite">
                  {(pageCourante - 1) * PAR_PAGE + 1} à {Math.min(pageCourante * PAR_PAGE, affiches.length)} sur{" "}
                  {affiches.length} membre{affiches.length > 1 ? "s" : ""}
                </span>
                {pages > 1 && (
                  <span className="flex items-center gap-2">
                    <BoutonIcone
                      icone={ChevronLeft}
                      label="Page précédente"
                      disabled={pageCourante === 1}
                      onClick={() => setPage(pageCourante - 1)}
                    />
                    <span className="min-w-[90px] text-center font-semibold text-encre">
                      Page {pageCourante} / {pages}
                    </span>
                    <BoutonIcone
                      icone={ChevronRight}
                      label="Page suivante"
                      disabled={pageCourante === pages}
                      onClick={() => setPage(pageCourante + 1)}
                    />
                  </span>
                )}
              </nav>
            )}
          </>
        )}
      </div>

      {peutCreer && (
        <>
          <PanneauCreation
            ouvert={creation}
            onOuvertChange={setCreation}
            filieres={filieres}
            roles={peutGererRoles ? roles : []}
            onCree={(m) => membres.setDonnees((liste) => [m, ...liste.filter((u) => u.id !== m.id)])}
          />
          <PanneauImport ouvert={importation} onOuvertChange={setImportation} onImporte={membres.recharger} />
        </>
      )}

      {peutModifier && (
        <PanneauModification
          membre={enEdition}
          onFermer={() => setEnEdition(null)}
          filieres={filieres}
          roles={roles}
          peutGererRoles={peutGererRoles}
          idConnecte={user?.id}
          onEnregistre={(m) => {
            remplacer(m)
            setEnEdition(null)
            toast({ title: "Membre modifié", description: "Les informations ont été enregistrées." })
          }}
          onPhotoChangee={remplacer}
          onReinitialiser={(m) => {
            setEnEdition(null)
            setAReinitialiser(m)
          }}
        />
      )}

      {peutModifier && (
        <ReinitialisationMotDePasse membre={aReinitialiser} onFermer={() => setAReinitialiser(null)} onReinitialise={remplacer} />
      )}

      <ConfirmDialog
        open={aSupprimer !== null}
        onOpenChange={(v) => !v && !suppression && setASupprimer(null)}
        title="Supprimer ce membre ?"
        description={
          aSupprimer
            ? `Le compte de ${nomComplet(aSupprimer)} (${aSupprimer.matricule}) sera supprimé définitivement. Ses publications restent en ligne.`
            : undefined
        }
        cancelText="Annuler"
        confirmText="Supprimer"
        confirmVariant="destructive"
        isLoading={suppression}
        onConfirm={supprimer}
      />
    </PageBureau>
  )
}

export default function PageMembresRoute() {
  return (
    <Suspense fallback={<Squelette lignes={6} className="px-5 pt-8 sm:px-10" />}>
      <PageMembres />
    </Suspense>
  )
}
