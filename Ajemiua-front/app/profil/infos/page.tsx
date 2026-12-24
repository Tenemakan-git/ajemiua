"use client"

import { api, ErreurApi } from "@/lib/api"
import { useState } from "react"
import { CreditCard, Lock, LogOut } from "lucide-react"
import { ChoixPhoto } from "@/components/back-office/choix-photo"
import { FormulaireMotDePasse } from "@/components/back-office/connexion/formulaire-mot-de-passe"
import { TitreEspace, useEspaceMembre } from "@/components/back-office/membre/coque-membre"
import { NotificationsPush } from "@/components/back-office/membre/notifications-push"
import {
  Bouton,
  CLASSE_SAISIE,
  Carte,
  Champ,
  Etiquette,
  LienBouton,
  MessageErreur,
} from "@/components/back-office/ui"
import { useAuth } from "@/contexts/AuthContext"
import { useMesInscriptions } from "@/hooks/use-mes-inscriptions"
import { formater } from "@/lib/dates"
import { cn } from "@/lib/utils"

// Longueurs maximales acceptées par l'API (PATCH /user/)
const MAX_NOM = 15
const MAX_TELEPHONE = 15
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const GENRES: Record<string, string> = { M: "Homme", F: "Femme" }

/** Champ en lecture seule (fixé par le bureau) */
function ChampFixe({ label, valeur, aide }: { label: string; valeur?: string | null; aide?: string }) {
  return (
    <Champ label={label} aide={aide}>
      {(id) => (
        <span className="relative block">
          <input id={id} value={valeur || "Non renseigné"} readOnly className={cn(CLASSE_SAISIE, "bg-brume pr-11 text-gris")} />
          <Lock className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-discret" strokeWidth={1.9} aria-hidden="true" />
        </span>
      )}
    </Champ>
  )
}

/** Photo de profil : envoyée dès qu'elle est choisie */
function PhotoProfil({ nom }: { nom: string }) {
  const { user } = useEspaceMembre()
  const { refreshUser } = useAuth()
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  const appliquer = async (action: () => Promise<unknown>) => {
    setEnvoi(true)
    setErreur(null)
    try {
      await action()
      await refreshUser()
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "La photo n'a pas pu être enregistrée.")
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <ChoixPhoto
        nom={nom}
        photo={user.photo}
        taille={120}
        enCours={envoi}
        onErreur={setErreur}
        onChoisir={(f) => appliquer(() => api.auth.changerPhoto(f))}
        onRetirer={() => appliquer(() => api.auth.retirerPhoto())}
        className="flex-col text-center [&>span:last-of-type]:items-center"
      />
      {erreur && <MessageErreur>{erreur}</MessageErreur>}
    </div>
  )
}

function InformationsPersonnelles() {
  const { user } = useEspaceMembre()
  const { refreshUser } = useAuth()
  const initial = { prenom: user.prenom ?? "", nom: user.nom ?? "", telephone: user.telephone ?? "", email: user.email ?? "" }
  const [valeurs, setValeurs] = useState(initial)
  const [envoi, setEnvoi] = useState(false)
  const [erreurs, setErreurs] = useState<Record<string, string>>({})
  const [erreur, setErreur] = useState<string | null>(null)
  const [enregistre, setEnregistre] = useState(false)

  const modifie = (Object.keys(initial) as (keyof typeof initial)[]).some((k) => valeurs[k].trim() !== initial[k])

  const changer = (cle: keyof typeof initial) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValeurs((v) => ({ ...v, [cle]: e.target.value }))
    setEnregistre(false)
  }

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault()
    setErreur(null)
    setEnregistre(false)
    const donnees = {
      prenom: valeurs.prenom.trim(),
      nom: valeurs.nom.trim(),
      telephone: valeurs.telephone.trim(),
      email: valeurs.email.trim() || null,
    }
    const manquants: Record<string, string> = {}
    if (!donnees.prenom) manquants.prenom = "Le prénom est obligatoire."
    if (!donnees.nom) manquants.nom = "Le nom est obligatoire."
    if (donnees.email && !EMAIL.test(donnees.email)) manquants.email = "Adresse e-mail invalide."
    setErreurs(manquants)
    if (Object.keys(manquants).length) return
    setEnvoi(true)
    try {
      await api.auth.modifierProfil(donnees)
      await refreshUser()
      setEnregistre(true)
    } catch (err) {
      if (err instanceof ErreurApi && Object.keys(err.champs).length) setErreurs(err.champs)
      else setErreur(err instanceof Error ? err.message : "Impossible d'enregistrer vos informations.")
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <Carte className="p-5 sm:p-7">
      <h2 className="font-serif text-2xl font-medium text-encre">Informations personnelles</h2>
      <p className="mb-5 mt-1.5 text-sm text-gris">
        Le matricule, la filière et le genre sont fixés par le bureau. Pour les corriger, écris au bureau.
      </p>
      <form onSubmit={enregistrer} noValidate>
        <div className="grid gap-[18px] sm:grid-cols-2">
          <Champ label="Prénom" requis erreur={erreurs.prenom}>
            {(id) => (
              <input
                id={id}
                value={valeurs.prenom}
                onChange={changer("prenom")}
                maxLength={MAX_NOM}
                autoComplete="given-name"
                aria-invalid={Boolean(erreurs.prenom)}
                disabled={envoi}
                className={CLASSE_SAISIE}
              />
            )}
          </Champ>
          <Champ label="Nom" requis erreur={erreurs.nom}>
            {(id) => (
              <input
                id={id}
                value={valeurs.nom}
                onChange={changer("nom")}
                maxLength={MAX_NOM}
                autoComplete="family-name"
                aria-invalid={Boolean(erreurs.nom)}
                disabled={envoi}
                className={CLASSE_SAISIE}
              />
            )}
          </Champ>
          <ChampFixe label="Matricule" valeur={user.matricule} />
          <ChampFixe label="Filière" valeur={user.filiere} />
          <ChampFixe label="Genre" valeur={user.genre ? GENRES[user.genre] ?? user.genre : null} />
          <Champ label="Téléphone" erreur={erreurs.telephone}>
            {(id) => (
              <input
                id={id}
                type="tel"
                inputMode="tel"
                value={valeurs.telephone}
                onChange={changer("telephone")}
                maxLength={MAX_TELEPHONE}
                autoComplete="tel"
                aria-invalid={Boolean(erreurs.telephone)}
                disabled={envoi}
                className={CLASSE_SAISIE}
              />
            )}
          </Champ>
          <Champ label="E-mail" erreur={erreurs.email} aide="Facultatif : pour que le bureau puisse t'écrire.">
            {(id) => (
              <input
                id={id}
                type="email"
                inputMode="email"
                value={valeurs.email}
                onChange={changer("email")}
                maxLength={254}
                autoComplete="email"
                aria-invalid={Boolean(erreurs.email)}
                disabled={envoi}
                className={CLASSE_SAISIE}
              />
            )}
          </Champ>
        </div>
        {erreur && (
          <div className="mt-5">
            <MessageErreur>{erreur}</MessageErreur>
          </div>
        )}
        <div className="mt-[22px] flex flex-wrap items-center justify-end gap-2.5">
          <p role="status" className="mr-auto text-[13px] font-medium text-[#0B5E3B]">
            {enregistre && "Informations enregistrées."}
          </p>
          <Bouton
            variante="discret"
            taille="sm"
            disabled={!modifie || envoi}
            onClick={() => {
              setValeurs(initial)
              setErreurs({})
              setErreur(null)
            }}
          >
            Annuler
          </Bouton>
          <Bouton type="submit" variante="vert" taille="sm" disabled={!modifie || envoi}>
            {envoi ? "Enregistrement…" : "Enregistrer"}
          </Bouton>
        </div>
      </form>
    </Carte>
  )
}

export default function MonProfil() {
  const { user, estBureau } = useEspaceMembre()
  const { logout } = useAuth()
  const { donnees: participations, chargement } = useMesInscriptions()
  const [motDePasseChange, setMotDePasseChange] = useState(false)
  const nom = `${user.prenom} ${user.nom}`

  return (
    <>
      <TitreEspace titre="Mon profil" />

      <div className="grid items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-7">
        <Carte className="p-6 text-center sm:p-7">
          <PhotoProfil nom={nom} />
          <p className="mt-3.5 font-serif text-[26px] font-medium text-encre">{nom}</p>
          {(user.filiere || user.niveau) && (
            <p className="mt-1 text-sm text-gris">{[user.filiere, user.niveau].filter(Boolean).join(" · ")}</p>
          )}
          <div className="mt-3.5 flex flex-wrap justify-center gap-2">
            <Etiquette ton="ok" point>
              Compte actif
            </Etiquette>
            <Etiquette ton="bleu">{estBureau ? "Bureau" : "Membre"}</Etiquette>
          </div>
          <dl className="mt-6 border-t border-trait text-left text-sm">
            {[
              ["Matricule", user.matricule],
              ["Membre depuis", formater(user.date_joined, { day: "numeric", month: "long", year: "numeric" })],
              ["Événements suivis", chargement ? "…" : String(participations.length)],
            ].map(([terme, valeur]) => (
              <div key={terme} className="flex justify-between gap-3 border-b border-[#EEF2EF] py-3">
                <dt className="text-gris">{terme}</dt>
                <dd className="text-right font-bold text-encre">{valeur || "—"}</dd>
              </div>
            ))}
          </dl>
          <LienBouton href="/profil/carte" variante="discret" taille="sm" className="mt-5 w-full">
            <CreditCard className="size-4" strokeWidth={1.9} aria-hidden="true" />
            Voir ma carte de membre
          </LienBouton>
          <button
            type="button"
            onClick={() => logout()}
            className="mt-2 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full text-sm font-bold text-[#9A2D1F] hover:bg-[#FBE7E4]"
          >
            <LogOut className="size-4" strokeWidth={1.9} aria-hidden="true" />
            Se déconnecter
          </button>
        </Carte>

        <div className="flex min-w-0 flex-col gap-6">
          <InformationsPersonnelles />

          <div className="grid items-start gap-6 xl:grid-cols-2">
            <Carte className="p-5 sm:p-7">
              <h2 className="mb-[18px] font-serif text-2xl font-medium text-encre">Mot de passe</h2>
              {motDePasseChange && (
                <p role="status" className="mb-4 rounded-2xl bg-[#E2F3EA] px-4 py-3 text-sm font-semibold text-[#0B5E3B]">
                  Mot de passe changé. Utilise-le à ta prochaine connexion.
                </p>
              )}
              <FormulaireMotDePasse user={user} onSucces={() => setMotDePasseChange(true)} />
            </Carte>

            <Carte className="px-5 pb-3 pt-5 sm:px-7 sm:pt-7">
              <h2 className="mb-2 font-serif text-2xl font-medium text-encre">Notifications</h2>
              <NotificationsPush />
            </Carte>
          </div>
        </div>
      </div>
    </>
  )
}
