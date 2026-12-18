"use client"

import { useState } from "react"
import { CheckCircle2, Download, FileSpreadsheet, FileText, X } from "lucide-react"
import { Bouton, Etiquette, MessageErreur, PanneauFormulaire, ZoneDepot } from "@/components/back-office/ui"
import { AdminService } from "@/lib/api/admin"
import { MOT_DE_PASSE_DEFAUT, exporterAccesPdf, telechargerModeleImport, type MembreCree } from "./outils"

interface ResultatImport {
  created_count: number
  error_count: number
  created: MembreCree[]
  errors: { row: number; detail: string }[]
}

const FORMATS = ".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

/** Import d'une liste Excel (.xlsx) ou CSV, puis bilan : comptes créés et erreurs ligne par ligne */
export function PanneauImport({
  ouvert,
  onOuvertChange,
  onImporte,
}: {
  ouvert: boolean
  onOuvertChange: (v: boolean) => void
  onImporte: () => void
}) {
  const [fichier, setFichier] = useState<File | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [resultat, setResultat] = useState<ResultatImport | null>(null)
  const [erreurPdf, setErreurPdf] = useState<string | null>(null)

  const reinitialiser = () => {
    setFichier(null)
    setErreur(null)
    setResultat(null)
    setErreurPdf(null)
  }

  const fermer = (v: boolean) => {
    onOuvertChange(v)
    if (!v) setTimeout(reinitialiser, 300)
  }

  const importer = async () => {
    if (!fichier) {
      setErreur("Choisissez d'abord un fichier Excel (.xlsx) ou CSV.")
      return
    }
    setEnvoi(true)
    setErreur(null)
    try {
      const r = (await AdminService.importUsers(fichier)) as ResultatImport
      setResultat(r)
      onImporte()
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "Erreur lors de l'importation.")
    } finally {
      setEnvoi(false)
    }
  }

  const telechargerAcces = async () => {
    if (!resultat) return
    try {
      setErreurPdf(null)
      await exporterAccesPdf(resultat.created)
    } catch (err) {
      setErreurPdf(err instanceof Error ? err.message : "Impossible de générer le PDF.")
    }
  }

  return (
    <PanneauFormulaire
      ouvert={ouvert}
      onOuvertChange={fermer}
      titre="Importer une liste"
      description="Chaque ligne du fichier devient un compte membre, avec un matricule généré."
      onSubmit={resultat ? () => fermer(false) : importer}
      pied={
        resultat ? (
          <>
            <Bouton variante="discret" taille="sm" onClick={reinitialiser}>
              Importer un autre fichier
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
            <Bouton type="submit" taille="sm" disabled={envoi || !fichier}>
              {envoi ? "Importation…" : "Importer"}
            </Bouton>
          </>
        )
      }
    >
      {erreur && <MessageErreur>{erreur}</MessageErreur>}

      {resultat ? (
        <div className="flex flex-col gap-4" role="status">
          <div className="flex flex-col gap-3 rounded-[18px] border border-[#BFE3CF] bg-[#EEF8F2] p-5">
            <p className="flex items-center gap-2.5 font-serif text-xl text-encre">
              <CheckCircle2 className="size-6 flex-none text-vert" strokeWidth={1.9} aria-hidden="true" />
              {resultat.created_count} compte{resultat.created_count > 1 ? "s" : ""} créé{resultat.created_count > 1 ? "s" : ""}
            </p>
            <p className="text-sm text-texte">
              Mot de passe de départ : <b>{resultat.created[0]?.credentials.password ?? MOT_DE_PASSE_DEFAUT}</b>. Téléchargez la
              liste des matricules pour la transmettre aux membres.
            </p>
            {resultat.created.length > 0 && (
              <Bouton variante="blanc" taille="sm" className="w-fit border border-bordure" onClick={telechargerAcces}>
                <Download className="size-[17px]" strokeWidth={1.9} aria-hidden="true" />
                Télécharger les accès (PDF)
              </Bouton>
            )}
            {erreurPdf && <span className="text-[13px] font-medium text-[#9A2D1F]">{erreurPdf}</span>}
          </div>

          {resultat.errors.length > 0 && (
            <div className="flex flex-col gap-2.5 rounded-[18px] border border-trait bg-white p-5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-serif text-lg text-encre">Lignes non importées</h3>
                <Etiquette ton="rouge">{resultat.error_count}</Etiquette>
              </div>
              <ul className="flex max-h-[300px] flex-col overflow-y-auto">
                {resultat.errors.map((e, i) => (
                  <li key={`${e.row}-${i}`} className="flex gap-3 border-t border-[#EEF2EF] py-2.5 text-sm first:border-t-0">
                    <span className="w-[70px] flex-none font-bold text-encre">Ligne {e.row}</span>
                    <span className="min-w-0 text-texte">{e.detail}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <>
          {fichier ? (
            <div className="flex items-center gap-3 rounded-[18px] border border-trait bg-white p-4">
              <span className="inline-flex size-10 flex-none items-center justify-center rounded-full bg-brume text-vert">
                {fichier.name.toLowerCase().endsWith(".csv") ? (
                  <FileText className="size-5" strokeWidth={1.8} aria-hidden="true" />
                ) : (
                  <FileSpreadsheet className="size-5" strokeWidth={1.8} aria-hidden="true" />
                )}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <b className="truncate text-sm text-encre">{fichier.name}</b>
                <span className="text-[13px] text-gris">{Math.max(1, Math.round(fichier.size / 1024))} Ko</span>
              </span>
              <button
                type="button"
                onClick={() => setFichier(null)}
                disabled={envoi}
                aria-label="Retirer le fichier"
                className="inline-flex size-10 flex-none items-center justify-center rounded-full border border-bordure text-gris hover:border-vert hover:text-vert"
              >
                <X className="size-[17px]" strokeWidth={1.9} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <ZoneDepot
              accept={FORMATS}
              titre="Glissez un fichier Excel ou CSV"
              aide="Formats .xlsx ou .csv, 10 Mo maximum."
              onFichiers={([f]) => {
                setErreur(null)
                setFichier(f ?? null)
              }}
            />
          )}

          <div className="flex flex-col gap-2 rounded-[18px] border border-trait bg-white p-5 text-sm text-texte">
            <h3 className="font-semibold text-encre">Colonnes attendues (1re ligne du fichier)</h3>
            <p>
              <code className="rounded bg-brume px-1.5 py-0.5 text-[13px]">nom</code>,{" "}
              <code className="rounded bg-brume px-1.5 py-0.5 text-[13px]">prenom</code>,{" "}
              <code className="rounded bg-brume px-1.5 py-0.5 text-[13px]">telephone</code>,{" "}
              <code className="rounded bg-brume px-1.5 py-0.5 text-[13px]">filiere</code>,{" "}
              <code className="rounded bg-brume px-1.5 py-0.5 text-[13px]">genre</code> (M ou F) ; facultatif :{" "}
              <code className="rounded bg-brume px-1.5 py-0.5 text-[13px]">matricule</code>.
            </p>
            <p className="text-gris">
              Mot de passe de départ : {MOT_DE_PASSE_DEFAUT}. L&apos;ancien format .xls n&apos;est pas accepté : enregistrez-le en
              .xlsx.
            </p>
            <button
              type="button"
              onClick={telechargerModeleImport}
              className="mt-1 inline-flex w-fit items-center gap-2 font-bold text-vert hover:text-surtitre"
            >
              <Download className="size-4" strokeWidth={1.9} aria-hidden="true" />
              Télécharger le modèle (.csv)
            </button>
          </div>
        </>
      )}
    </PanneauFormulaire>
  )
}
