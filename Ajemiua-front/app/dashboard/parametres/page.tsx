"use client"

import { useEffect, useState } from "react"
import { Lock } from "lucide-react"
import { PageBureau } from "@/components/back-office/coque-bureau"
import { Reglage } from "@/components/back-office/reglage"
import {
  Bouton,
  Carte,
  Champ,
  CLASSE_SAISIE,
  MessageErreur,
  Onglets,
  PiedFormulaire,
  Squelette,
  Vide,
} from "@/components/back-office/ui"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useAuth } from "@/contexts/AuthContext"
import { useChargement } from "@/hooks/use-chargement"
import { useOngletUrl } from "@/hooks/use-onglet-url"
import { usePermissions } from "@/hooks/use-permissions"
import { useToast } from "@/hooks/use-toast"
import { api, ErreurApi, messageErreur } from "@/lib/api"
import type { Parametres } from "@/lib/api/parametres"
import { cn } from "@/lib/utils"

type Rubrique = "association" | "adhesions" | "notifications" | "annee" | "securite"

/** Une seule rubrique à l'écran. `champs` sert à signaler les changements et à ouvrir celle qui a une erreur. */
const RUBRIQUES: { cle: Rubrique; label: string; champs: (keyof Parametres)[] }[] = [
  {
    cle: "association",
    label: "Association",
    champs: ["nom_complet", "sigle", "email_contact", "telephone", "adresse", "facebook", "whatsapp"],
  },
  {
    cle: "adhesions",
    label: "Adhésions",
    champs: [
      "adhesions_ouvertes",
      "validation_demandes",
      "changement_mot_de_passe",
      "mot_de_passe_initial",
      "prefixe_matricule",
    ],
  },
  {
    cle: "notifications",
    label: "Notifications",
    champs: ["notif_evenement", "notif_actualite", "rappel_avant_evenement", "rappel_du_jour", "heure_rappel_du_jour"],
  },
  { cle: "annee", label: "Année universitaire", champs: ["annee_universitaire", "rentree", "fin_annee"] },
  { cle: "securite", label: "Sécurité", champs: ["duree_session_jours", "tentatives_max", "duree_blocage_minutes"] },
]

const CLES = RUBRIQUES.map((r) => r.cle)

const GRILLE = "grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-4"
const LIGNE = "border-t border-[#EEF2EF] pt-3"

function EnTete({ titre, texte }: { titre: string; texte: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="font-serif text-[26px] font-medium text-encre">{titre}</h2>
      <p className="text-sm leading-normal text-texte">{texte}</p>
    </div>
  )
}

type CleTexte = {
  [C in keyof Parametres]-?: Parametres[C] extends string | null | undefined ? C : never
}[keyof Parametres]

export default function PageParametres() {
  const { can } = usePermissions()
  const { logout } = useAuth()
  const { toast } = useToast()
  const peutLire = can("settings:read")
  const peutModifier = can("settings:update")
  const { donnees, chargement, erreur, recharger, setDonnees } = useChargement<Parametres | null>(
    () => (peutLire ? api.parametres.detail() : Promise.resolve(null)),
    null,
    [peutLire],
  )
  const [f, setF] = useState<Parametres | null>(null)
  const [erreurs, setErreurs] = useState<Record<string, string>>({})
  const [erreurApi, setErreurApi] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [confirmation, setConfirmation] = useState(false)
  const [rubrique, ouvrir] = useOngletUrl(CLES, "association")

  useEffect(() => setF(donnees), [donnees])

  if (!peutLire) {
    return (
      <PageBureau surtitre="Réglages" titre="Paramètres">
        <Vide icone={Lock} titre="Accès refusé" texte="Ton rôle ne permet pas de consulter les paramètres." />
      </PageBureau>
    )
  }
  if (!f || !donnees) {
    return (
      <PageBureau surtitre="Réglages" titre="Paramètres">
        {erreur ? <MessageErreur onReessayer={recharger}>{erreur}</MessageErreur> : <Squelette lignes={6} />}
      </PageBureau>
    )
  }

  // Seuls les champs changés sont envoyés : deux personnes peuvent modifier des sections différentes
  const changements = Object.fromEntries(
    (Object.keys(f) as (keyof Parametres)[]).filter((c) => f[c] !== donnees[c]).map((c) => [c, f[c]]),
  ) as Partial<Parametres>
  const modifie = Object.keys(changements).length > 0
  const fige = !peutModifier || envoi || chargement

  const maj = <C extends keyof Parametres>(cle: C, valeur: Parametres[C]) => {
    setF((p) => p && { ...p, [cle]: valeur })
    setErreurs((p) => Object.fromEntries(Object.entries(p).filter(([c]) => c !== cle)))
  }

  const estModifiee = (champs: (keyof Parametres)[]) => champs.some((c) => c in changements)

  const enregistrer = async () => {
    setEnvoi(true)
    setErreurs({})
    setErreurApi(null)
    try {
      setDonnees(await api.parametres.modifier(changements))
      toast({ title: "Paramètres enregistrés" })
    } catch (e) {
      const champs = e instanceof ErreurApi ? e.champs : {}
      setErreurs(champs)
      const fautive = RUBRIQUES.find((x) => x.champs.some((c) => champs[c]))
      if (fautive) ouvrir(fautive.cle)
      setErreurApi(Object.keys(champs).length ? "Certains champs sont à corriger." : messageErreur(e))
    } finally {
      setEnvoi(false)
    }
  }

  const deconnecter = async () => {
    setEnvoi(true)
    try {
      const { message } = await api.parametres.deconnecterTous()
      toast({ title: "Sessions fermées", description: message })
      await logout()
    } catch (e) {
      toast({ title: "Erreur", description: messageErreur(e), variant: "destructive" })
    } finally {
      setEnvoi(false)
      setConfirmation(false)
    }
  }

  const texte = (cle: CleTexte, label: string, props: React.ComponentProps<"input"> = {}, aide?: string) => (
    <Champ label={label} erreur={erreurs[cle]} aide={aide}>
      {(id) => (
        <input
          id={id}
          className={CLASSE_SAISIE}
          value={f[cle] ?? ""}
          onChange={(e) => maj(cle, e.target.value as never)}
          disabled={fige}
          aria-invalid={!!erreurs[cle]}
          {...props}
        />
      )}
    </Champ>
  )

  const reglage = (cle: keyof Parametres, label: string, aide?: string) => (
    <Reglage
      label={label}
      aide={aide}
      actif={!!f[cle]}
      onChange={(v) => maj(cle, v as never)}
      disabled={fige}
      className={LIGNE}
    />
  )

  const blocage = `${f.tentatives_max}|${f.duree_blocage_minutes}`
  const choixBlocage = [...new Set(["5|15", "3|30", blocage])]
  const choixSession = [...new Set([30, 7, 1, f.duree_session_jours])]

  return (
    <PageBureau surtitre="Réglages" titre="Paramètres">
      {!peutModifier && (
        <p className="rounded-2xl bg-bleu-pale px-4 py-3 text-sm text-surtitre">
          Lecture seule : ton rôle ne permet pas de modifier les paramètres.
        </p>
      )}
      {erreurApi && <MessageErreur>{erreurApi}</MessageErreur>}

      <div className="flex items-start gap-6">
        <nav
          aria-label="Rubriques des paramètres"
          className="hidden w-[220px] flex-none flex-col gap-0.5 rounded-[22px] border border-trait bg-white p-3 lg:flex"
        >
          {RUBRIQUES.map((x) => (
            <button
              key={x.cle}
              type="button"
              aria-current={x.cle === rubrique ? "page" : undefined}
              onClick={() => ouvrir(x.cle)}
              className={cn(
                "flex min-h-[42px] items-center justify-between gap-2 rounded-xl px-3.5 text-left text-sm font-semibold transition-colors",
                x.cle === rubrique ? "bg-[#E2F3EA] text-vert" : "text-texte hover:bg-brume hover:text-vert",
              )}
            >
              {x.label}
              {estModifiee(x.champs) && (
                <span className="size-2 flex-none rounded-full bg-bleu-fonce">
                  <span className="sr-only">(modifications non enregistrées)</span>
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <Onglets<Rubrique>
            className="lg:hidden"
            label="Rubriques des paramètres"
            actif={rubrique}
            onChange={ouvrir}
            onglets={RUBRIQUES.map((x) => ({ cle: x.cle, label: x.label }))}
          />
          <Carte className="flex flex-col gap-4 p-5 sm:p-[26px]">
            {rubrique === "association" && (
              <>
                <EnTete
                  titre="Coordonnées publiques"
                  texte="Affichées en bas du site et sur la page Contact. Un champ vide garde la coordonnée d'origine."
                />
                <div className={GRILLE}>
                  {texte("nom_complet", "Nom complet", { maxLength: 150 })}
                  {texte("email_contact", "E-mail de contact", { type: "email" })}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {texte("sigle", "Sigle", { maxLength: 20 })}
                  {texte("telephone", "Téléphone", { type: "tel", maxLength: 30 })}
                </div>
                {texte("adresse", "Adresse", { maxLength: 255 })}
                <div className="grid grid-cols-2 gap-4">
                  {texte("facebook", "Page Facebook", { maxLength: 255, placeholder: "facebook.com/…" })}
                  {texte("whatsapp", "Lien WhatsApp", { maxLength: 255, placeholder: "chat.whatsapp.com/…" })}
                </div>
              </>
            )}

            {rubrique === "adhesions" && (
              <>
                <EnTete titre="Comptes des membres" texte="Comment les étudiants rejoignent l'espace membre." />
                {reglage(
                  "adhesions_ouvertes",
                  "Accepter les demandes d'adhésion en ligne",
                  "Le lien vers « Devenir membre » apparaît sur la page de connexion.",
                )}
                {reglage(
                  "validation_demandes",
                  "Valider chaque demande avant de créer le compte",
                  "Les demandes arrivent dans Membres, onglet « Demandes ». Sinon, le compte est créé et ses identifiants affichés dès l'envoi du formulaire.",
                )}
                {reglage(
                  "changement_mot_de_passe",
                  "Changer le mot de passe à la première connexion",
                  "Pour les nouveaux comptes. Après une réinitialisation, c'est toujours obligatoire.",
                )}
                <div className={GRILLE}>
                  {texte(
                    "mot_de_passe_initial",
                    "Mot de passe initial",
                    { maxLength: 64, autoComplete: "off" },
                    "Donné aux nouveaux membres et après une réinitialisation.",
                  )}
                  <Champ label="Préfixe du matricule" aide="Pour les prochains comptes seulement.">
                    {(id) => (
                      <select
                        id={id}
                        className={CLASSE_SAISIE}
                        value={f.prefixe_matricule}
                        onChange={(e) => maj("prefixe_matricule", e.target.value as Parametres["prefixe_matricule"])}
                        disabled={fige}
                      >
                        <option value="filiere">Selon la filière (INF, DRO, GES…)</option>
                        <option value="aje">AJE + numéro</option>
                      </select>
                    )}
                  </Champ>
                </div>
              </>
            )}

            {rubrique === "notifications" && (
              <>
                <EnTete
                  titre="Envois automatiques"
                  texte="Envoyés aux membres qui ont accepté les notifications sur leur appareil."
                />
                {reglage("notif_evenement", "Nouvel événement publié")}
                {reglage("notif_actualite", "Nouvelle actualité publiée")}
                {reglage(
                  "rappel_avant_evenement",
                  "Rappel 1 heure avant un événement",
                  "Seulement pour les membres inscrits.",
                )}
                {reglage(
                  "rappel_du_jour",
                  "Rappel du jour",
                  "Un verset, un hadith ou une invocation de la rubrique Rappels, chaque jour.",
                )}
                <div className={GRILLE}>
                  {texte(
                    "heure_rappel_du_jour",
                    "Heure du rappel du jour",
                    { type: "time", disabled: fige || !f.rappel_du_jour },
                    "Heure d'Abidjan",
                  )}
                </div>
              </>
            )}

            {rubrique === "annee" && (
              <>
                <EnTete titre="Calendrier" texte="Les dates de référence de l'année en cours." />
                <div className={GRILLE}>
                  {texte("annee_universitaire", "Année en cours", { maxLength: 9, placeholder: "2026-2027" })}
                  {texte("rentree", "Rentrée", { type: "date" })}
                  {texte("fin_annee", "Fin d'année", { type: "date" })}
                </div>
              </>
            )}

            {rubrique === "securite" && (
              <>
                <EnTete titre="Sessions et accès" texte="S'applique à tous les comptes, bureau compris." />
                <div className={GRILLE}>
                  <Champ
                    label="Rester connecté pendant"
                    aide="Sans utiliser le site. S'applique aux prochaines connexions."
                  >
                    {(id) => (
                      <select
                        id={id}
                        className={CLASSE_SAISIE}
                        value={f.duree_session_jours}
                        onChange={(e) => maj("duree_session_jours", Number(e.target.value))}
                        disabled={fige}
                      >
                        {choixSession.map((j) => (
                          <option key={j} value={j}>
                            {j} jour{j > 1 ? "s" : ""}
                          </option>
                        ))}
                      </select>
                    )}
                  </Champ>
                  <Champ label="Tentatives avant blocage" aide="Réinitialiser le mot de passe d'un membre le débloque.">
                    {(id) => (
                      <select
                        id={id}
                        className={CLASSE_SAISIE}
                        value={blocage}
                        onChange={(e) => {
                          const [tentatives, minutes] = e.target.value.split("|").map(Number)
                          maj("tentatives_max", tentatives)
                          maj("duree_blocage_minutes", minutes)
                        }}
                        disabled={fige}
                      >
                        {choixBlocage.map((c) => {
                          const [tentatives, minutes] = c.split("|")
                          return (
                            <option key={c} value={c}>
                              {tentatives} tentatives, {minutes} min de pause
                            </option>
                          )
                        })}
                      </select>
                    )}
                  </Champ>
                </div>
                <Reglage
                  label="Prévenir le membre par e-mail en cas de nouvelle connexion"
                  aide="Pas encore disponible : l'envoi d'e-mails n'est pas configuré sur le serveur."
                  actif={false}
                  onChange={() => {}}
                  disabled
                  className={LIGNE}
                />
                {peutModifier && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FBE7E4] p-4 text-[#9A2D1F]">
                    <span className="flex min-w-0 flex-[1_1_240px] flex-col gap-0.5">
                      <b>Déconnecter tout le monde</b>
                      <span className="text-[13px]">
                        Ferme toutes les sessions ouvertes, la tienne comprise. Chacun devra se reconnecter.
                      </span>
                    </span>
                    <Bouton
                      variante="discret"
                      taille="sm"
                      className="border-[#F0C4BD] text-[#9A2D1F] hover:border-[#9A2D1F]"
                      disabled={envoi}
                      onClick={() => setConfirmation(true)}
                    >
                      Déconnecter
                    </Bouton>
                  </div>
                )}
              </>
            )}
            {peutModifier && (
              <PiedFormulaire>
                {modifie && <span className="mr-auto text-[13px] text-gris">Modifications non enregistrées</span>}
                <Bouton
                  variante="discret"
                  taille="sm"
                  disabled={!modifie || envoi}
                  onClick={() => {
                    setF(donnees)
                    setErreurs({})
                    setErreurApi(null)
                  }}
                >
                  Annuler
                </Bouton>
                <Bouton taille="sm" disabled={!modifie || envoi} onClick={enregistrer}>
                  {envoi ? "Enregistrement…" : "Enregistrer"}
                </Bouton>
              </PiedFormulaire>
            )}
          </Carte>
        </div>
      </div>

      <ConfirmDialog
        open={confirmation}
        onOpenChange={(o) => !o && !envoi && setConfirmation(false)}
        title="Déconnecter tout le monde ?"
        description="Tous les membres, toi compris, devront se reconnecter. Une page déjà ouverte peut rester active jusqu'à 15 minutes."
        cancelText="Annuler"
        confirmText="Déconnecter"
        confirmVariant="destructive"
        isLoading={envoi}
        onConfirm={deconnecter}
      />
    </PageBureau>
  )
}
