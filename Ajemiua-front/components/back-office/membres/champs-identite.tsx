"use client"

import { useId } from "react"
import { CLASSE_SAISIE, Champ } from "@/components/back-office/ui"
import { GENRES } from "./outils"

export interface Identite {
  nom: string
  prenom: string
  telephone: string
  filiere: string
  niveau: string
  genre: string
  email: string
}

export const IDENTITE_VIDE: Identite = { nom: "", prenom: "", telephone: "", filiere: "", niveau: "", genre: "", email: "" }

/** Niveaux proposés (le formulaire d'adhésion propose les mêmes) */
export const NIVEAUX = ["Licence 1", "Licence 2", "Licence 3", "Master 1", "Master 2", "Doctorat"]

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Mêmes règles que l'API (nom et prénom ≤ 15, filière ≤ 50, genre M/F) */
export function verifierIdentite(v: Identite): Partial<Record<keyof Identite, string>> {
  const e: Partial<Record<keyof Identite, string>> = {}
  if (!v.nom.trim()) e.nom = "Le nom est requis."
  if (!v.prenom.trim()) e.prenom = "Le prénom est requis."
  if (!v.telephone.trim()) e.telephone = "Le téléphone est requis."
  if (!v.filiere.trim()) e.filiere = "La filière est requise."
  if (!v.genre) e.genre = "Le genre est requis."
  if (v.email.trim() && !EMAIL.test(v.email.trim())) e.email = "Adresse e-mail invalide."
  return e
}

/** Nom, prénom, filière, niveau, téléphone, genre, e-mail : communs à la création et à la modification */
export function ChampsIdentite({
  valeurs,
  onChange,
  erreurs = {},
  filieres = [],
  desactive,
}: {
  valeurs: Identite
  onChange: (v: Identite) => void
  erreurs?: Partial<Record<keyof Identite, string>>
  filieres?: string[]
  desactive?: boolean
}) {
  const idListe = useId()
  const maj = (cle: keyof Identite) => (e: { target: { value: string } }) => onChange({ ...valeurs, [cle]: e.target.value })

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ label="Nom" requis erreur={erreurs.nom}>
          {(id) => (
            <input id={id} className={CLASSE_SAISIE} value={valeurs.nom} onChange={maj("nom")} maxLength={15} autoComplete="off" disabled={desactive} aria-invalid={!!erreurs.nom} />
          )}
        </Champ>
        <Champ label="Prénom" requis erreur={erreurs.prenom}>
          {(id) => (
            <input id={id} className={CLASSE_SAISIE} value={valeurs.prenom} onChange={maj("prenom")} maxLength={15} autoComplete="off" disabled={desactive} aria-invalid={!!erreurs.prenom} />
          )}
        </Champ>
      </div>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
      <Champ label="Filière" requis erreur={erreurs.filiere}>
        {(id) => (
          <>
            <input
              id={id}
              className={CLASSE_SAISIE}
              value={valeurs.filiere}
              onChange={maj("filiere")}
              maxLength={50}
              list={idListe}
              autoComplete="off"
              disabled={desactive}
              aria-invalid={!!erreurs.filiere}
            />
            <datalist id={idListe}>
              {filieres.map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
          </>
        )}
      </Champ>
        <Champ label="Niveau" aide="Sur la carte de membre.">
          {(id) => (
            <select id={id} className={CLASSE_SAISIE} value={valeurs.niveau} onChange={maj("niveau")} disabled={desactive}>
              <option value="">Non précisé</option>
              {(NIVEAUX.includes(valeurs.niveau) || !valeurs.niveau ? NIVEAUX : [valeurs.niveau, ...NIVEAUX]).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          )}
        </Champ>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ label="Téléphone" requis erreur={erreurs.telephone}>
          {(id) => (
            <input id={id} type="tel" inputMode="tel" className={CLASSE_SAISIE} value={valeurs.telephone} onChange={maj("telephone")} maxLength={15} autoComplete="off" disabled={desactive} aria-invalid={!!erreurs.telephone} />
          )}
        </Champ>
        <Champ label="Genre" requis erreur={erreurs.genre}>
          {(id) => (
            <select id={id} className={CLASSE_SAISIE} value={valeurs.genre} onChange={maj("genre")} disabled={desactive} aria-invalid={!!erreurs.genre}>
              <option value="">Choisir…</option>
              {GENRES.map((g) => (
                <option key={g.valeur} value={g.valeur}>
                  {g.label}
                </option>
              ))}
            </select>
          )}
        </Champ>
      </div>
      <Champ label="E-mail" erreur={erreurs.email} aide="Facultatif.">
        {(id) => (
          <input id={id} type="email" inputMode="email" className={CLASSE_SAISIE} value={valeurs.email} onChange={maj("email")} maxLength={254} autoComplete="off" disabled={desactive} aria-invalid={!!erreurs.email} />
        )}
      </Champ>
    </>
  )
}
