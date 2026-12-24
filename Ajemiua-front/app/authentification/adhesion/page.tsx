"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { CircleCheck } from "lucide-react"
import { CadreConnexion, LogoConnexion } from "@/components/back-office/connexion/cadre-connexion"
import { ChoixSegmente } from "@/components/back-office/choix-segmente"
import { CarteIdentifiants } from "@/components/back-office/membres/carte-identifiants"
import { Bouton, CLASSE_SAISIE, Champ, Coche, LienBouton, MessageErreur } from "@/components/back-office/ui"
import { useParametresPublics } from "@/hooks/use-contact"
import { api, ErreurApi, messageErreur } from "@/lib/api"
import type { ReponseDemande } from "@/lib/api/adhesions"

const FILIERES = ["Informatique", "Droit", "Gestion", "Communication", "Sciences économiques"]
const NIVEAUX = ["Licence 1", "Licence 2", "Licence 3", "Master 1", "Master 2"]
const AUTRE = "autre"

const VIDE = { nom: "", prenom: "", telephone: "", email: "", filiere: "", autreFiliere: "", niveau: "", genre: "" as "" | "F" | "M" }
type Erreurs = Partial<Record<keyof typeof VIDE | "consentement", string>>

function verifier(v: typeof VIDE, accord: boolean): Erreurs {
  const e: Erreurs = {}
  if (!v.nom.trim()) e.nom = "Indique ton nom."
  if (!v.prenom.trim()) e.prenom = "Indique ton prénom."
  if (!/^\+?\d{8,14}$/.test(v.telephone.replace(/[\s.\-()]/g, ""))) e.telephone = "Indique un numéro valide."
  if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "Adresse e-mail invalide."
  if (!v.filiere) e.filiere = "Choisis ta filière."
  if (v.filiere === AUTRE && !v.autreFiliere.trim()) e.autreFiliere = "Précise ta filière."
  if (!v.niveau) e.niveau = "Choisis ton niveau."
  if (!v.genre) e.genre = "Choisis une réponse."
  if (!accord) e.consentement = "Ton accord est nécessaire pour envoyer la demande."
  return e
}

export default function DevenirMembre() {
  const reglages = useParametresPublics()
  const [v, setV] = useState(VIDE)
  const [accord, setAccord] = useState(false)
  const [erreurs, setErreurs] = useState<Erreurs>({})
  const [erreur, setErreur] = useState<string | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [reponse, setReponse] = useState<ReponseDemande | null>(null)

  const maj = <C extends keyof typeof VIDE>(cle: C, valeur: (typeof VIDE)[C]) => {
    setV((p) => ({ ...p, [cle]: valeur }))
    setErreurs((p) => ({ ...p, [cle]: undefined }))
  }

  const envoyer = async (ev: FormEvent) => {
    ev.preventDefault()
    setErreur(null)
    const e = verifier(v, accord)
    setErreurs(e)
    if (Object.values(e).some(Boolean) || !v.genre) return
    setEnvoi(true)
    try {
      setReponse(
        await api.adhesions.envoyer({
          nom: v.nom.trim(),
          prenom: v.prenom.trim(),
          telephone: v.telephone.trim(),
          email: v.email.trim() || null,
          filiere: v.filiere === AUTRE ? v.autreFiliere.trim() : v.filiere,
          niveau: v.niveau,
          genre: v.genre,
          consentement: accord,
        }),
      )
      window.scrollTo({ top: 0 })
    } catch (err) {
      const champs = err instanceof ErreurApi ? err.champs : {}
      setErreurs(champs as Erreurs)
      setErreur(Object.keys(champs).length ? "Certains champs sont à corriger." : messageErreur(err))
    } finally {
      setEnvoi(false)
    }
  }

  const saisie = (
    cle: "nom" | "prenom" | "telephone" | "email" | "autreFiliere",
    props: React.ComponentProps<"input">,
    label: string,
    requis = true,
  ) => (
    <Champ label={label} requis={requis} erreur={erreurs[cle]}>
      {(id) => (
        <input
          id={id}
          className={CLASSE_SAISIE}
          value={v[cle]}
          onChange={(e) => maj(cle, e.target.value)}
          disabled={envoi}
          aria-invalid={!!erreurs[cle]}
          {...props}
        />
      )}
    </Champ>
  )

  if (reponse) {
    return (
      <CadreConnexion>
        <div role="status" className="flex w-full max-w-[480px] flex-col gap-[18px]">
          <LogoConnexion />
          <CircleCheck className="mt-2.5 size-12 text-vert" strokeWidth={1.6} aria-hidden="true" />
          <h1 className="font-serif text-[34px] font-medium leading-[1.05] sm:text-[42px]">
            {reponse.credentials ? "Bienvenue parmi nous" : "Demande envoyée"}
          </h1>
          {reponse.credentials ? (
            <>
              <p className="text-[15px] leading-normal text-gris">
                Ton compte est prêt. Note bien ces identifiants, ils ne seront plus affichés.
              </p>
              <CarteIdentifiants
                nom={`${v.prenom} ${v.nom}`}
                matricule={reponse.credentials.matricule}
                motDePasse={reponse.credentials.password}
                pourSoi
              />
              <LienBouton href="/authentification/login" variante="vert" taille="md">
                Se connecter
              </LienBouton>
            </>
          ) : (
            <>
              <p className="text-[15px] leading-normal text-gris">
                Le bureau vérifie ta demande, puis te contacte au {v.telephone} pour te donner ton matricule et ton mot de
                passe de départ.
              </p>
              <LienBouton href="/" variante="discret" taille="md">
                Retour au site
              </LienBouton>
            </>
          )}
        </div>
      </CadreConnexion>
    )
  }

  return (
    <CadreConnexion>
      <form onSubmit={envoyer} noValidate className="flex w-full max-w-[520px] flex-col gap-[18px]">
        <LogoConnexion />
        <div className="mt-2.5 flex flex-col gap-2">
          <h1 className="font-serif text-[34px] font-medium leading-[1.05] sm:text-[42px]">Devenir membre</h1>
          <p className="text-[15px] leading-normal text-gris">
            Remplis ta demande. Le bureau la vérifie et te transmet ton matricule, avec un mot de passe à changer à la
            première connexion.
          </p>
        </div>

        {reglages?.adhesions_ouvertes === false ? (
          <p className="rounded-2xl bg-bleu-pale px-4 py-3.5 text-sm leading-normal text-surtitre">
            Les demandes en ligne sont fermées pour le moment.{" "}
            <Link href="/contact" className="font-bold underline underline-offset-2">
              Contacte le bureau
            </Link>{" "}
            pour nous rejoindre.
          </p>
        ) : (
          <>
            {erreur && <MessageErreur>{erreur}</MessageErreur>}
            <div className="grid gap-4 sm:grid-cols-2">
              {saisie("nom", { autoComplete: "family-name", maxLength: 15 }, "Nom")}
              {saisie("prenom", { autoComplete: "given-name", maxLength: 15 }, "Prénoms")}
              {saisie("telephone", { type: "tel", autoComplete: "tel", maxLength: 25, placeholder: "07 00 00 00 00" }, "Téléphone")}
              {saisie("email", { type: "email", autoComplete: "email", maxLength: 254 }, "E-mail (facultatif)", false)}
              <Champ label="Filière" requis erreur={erreurs.filiere}>
                {(id) => (
                  <select id={id} className={CLASSE_SAISIE} value={v.filiere} onChange={(e) => maj("filiere", e.target.value)} disabled={envoi} aria-invalid={!!erreurs.filiere}>
                    <option value="">Choisir…</option>
                    {FILIERES.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                    <option value={AUTRE}>Autre filière</option>
                  </select>
                )}
              </Champ>
              <Champ label="Niveau" requis erreur={erreurs.niveau}>
                {(id) => (
                  <select id={id} className={CLASSE_SAISIE} value={v.niveau} onChange={(e) => maj("niveau", e.target.value)} disabled={envoi} aria-invalid={!!erreurs.niveau}>
                    <option value="">Choisir…</option>
                    {NIVEAUX.map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                )}
              </Champ>
            </div>
            {v.filiere === AUTRE && saisie("autreFiliere", { maxLength: 50 }, "Ta filière")}

            <div className="flex flex-col gap-1">
              <ChoixSegmente<"" | "F" | "M">
                legende="Tu es"
                valeur={v.genre}
                onChange={(g) => maj("genre", g)}
                options={[
                  { valeur: "F", label: "Une sœur" },
                  { valeur: "M", label: "Un frère" },
                ]}
              />
              {erreurs.genre && <span className="text-[13px] font-medium text-[#9A2D1F]">{erreurs.genre}</span>}
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-start gap-3 text-sm leading-normal text-texte">
                <span className="pt-0.5">
                  <Coche
                    coche={accord}
                    onChange={(x) => {
                      setAccord(x)
                      setErreurs((p) => ({ ...p, consentement: undefined }))
                    }}
                    label="J'accepte que l'AJEMIUA garde ces informations"
                    disabled={envoi}
                  />
                </span>
                <span className="cursor-pointer" onClick={() => !envoi && setAccord((x) => !x)}>
                  J&apos;accepte que l&apos;AJEMIUA garde ces informations pour gérer mon adhésion et m&apos;envoyer ses
                  annonces.
                </span>
              </div>
              {erreurs.consentement && <span className="text-[13px] font-medium text-[#9A2D1F]">{erreurs.consentement}</span>}
            </div>

            <Bouton type="submit" variante="vert" taille="md" disabled={envoi} className="w-full text-base">
              {envoi ? "Envoi…" : "Envoyer ma demande"}
            </Bouton>
          </>
        )}

        <p className="text-center text-sm text-gris">
          Déjà membre ?{" "}
          <Link href="/authentification/login" className="font-bold text-vert hover:text-surtitre">
            Se connecter
          </Link>
        </p>
      </form>
    </CadreConnexion>
  )
}
