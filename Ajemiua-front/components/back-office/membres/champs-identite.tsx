"use client"

import { useId } from "react"
import { CLASSE_SAISIE, Champ } from "@/components/back-office/ui"
import { GENRES } from "./outils"

export interface Identite {
  nom: string
  prenom: string
  telephone: string
  filiere: string
  genre: string
}

export const IDENTITE_VIDE: Identite = { nom: "", prenom: "", telephone: "", filiere: "", genre: "" }

/** Mêmes règles que l'API (nom et prénom ≤ 15, filière ≤ 50, genre M/F) */
export function verifierIdentite(v: Identite): Partial<Record<keyof Identite, string>> {
  const e: Partial<Record<keyof Identite, string>> = {}
  if (!v.nom.trim()) e.nom = "Le nom est requis."
  if (!v.prenom.trim()) e.prenom = "Le prénom est requis."
  if (!v.telephone.trim()) e.telephone = "Le téléphone est requis."
  if (!v.filiere.trim()) e.filiere = "La filière est requise."
  if (!v.genre) e.genre = "Le genre est requis."
  return e
}

/** Nom, prénom, filière, téléphone, genre : communs à la création et à la modification */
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
      <Champ label="Filière" requis erreur={erreurs.filiere} aide="Ses trois premières lettres forment le début du matricule.">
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
    </>
  )
}
