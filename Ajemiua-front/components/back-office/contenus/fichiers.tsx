"use client"

/** Choix d'une image (avec aperçu) ou de fichiers PDF, pour les formulaires de contenu du bureau */
import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { ExternalLink, FileText, X } from "lucide-react"
import { Bouton, BoutonIcone, ZoneDepot } from "@/components/back-office/ui"
import { cn } from "@/lib/utils"

/** Limite des pièces jointes acceptée par l'API (10 Mo) */
export const MAX_PDF_OCTETS = 10 * 1024 * 1024

/** 4,2 Mo · 820 Ko */
export function formatTaille(octets: number): string {
  if (octets >= 1024 * 1024) return `${(octets / (1024 * 1024)).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`
  return `${Math.max(1, Math.round(octets / 1024))} Ko`
}

/** Adresse locale d'un fichier choisi, libérée quand il change */
export function useApercuFichier(fichier: File | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!fichier) {
      setUrl(null)
      return
    }
    const u = URL.createObjectURL(fichier)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [fichier])
  return url
}

function Entete({ id, label, requis }: { id: string; label: ReactNode; requis?: boolean }) {
  return (
    <span id={id} className="text-sm font-semibold text-encre">
      {label}
      {requis && <span className="text-[#9A2D1F]"> *</span>}
    </span>
  )
}

function Message({ erreur, aide }: { erreur?: string | null; aide?: ReactNode }) {
  if (erreur) return <span className="text-[13px] font-medium text-[#9A2D1F]">{erreur}</span>
  return aide ? <span className="text-[13px] font-medium text-gris">{aide}</span> : null
}

/** Image unique : aperçu de l'image actuelle ou choisie, bouton « Remplacer » */
export function ChoixImage({
  label,
  existante,
  fichier,
  onFichier,
  requis,
  erreur,
  aide,
  alt = "",
  className,
}: {
  label: ReactNode
  /** adresse de l'image déjà enregistrée */
  existante?: string | null
  fichier: File | null
  onFichier: (f: File | null) => void
  requis?: boolean
  erreur?: string | null
  aide?: ReactNode
  alt?: string
  className?: string
}) {
  const id = useId()
  const entree = useRef<HTMLInputElement>(null)
  const apercu = useApercuFichier(fichier)
  const src = apercu ?? existante ?? null

  return (
    <div role="group" aria-labelledby={id} className={cn("flex min-w-0 flex-col gap-2.5", className)}>
      <Entete id={id} label={label} requis={requis} />
      {src ? (
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} className="block h-[170px] w-full rounded-2xl bg-brume object-cover" />
          <div className="absolute bottom-3 right-3 flex flex-wrap justify-end gap-2">
            {fichier && existante && (
              <Bouton variante="discret" taille="sm" className="min-h-10 bg-white px-4" onClick={() => onFichier(null)}>
                Garder l&apos;actuelle
              </Bouton>
            )}
            <Bouton variante="discret" taille="sm" className="min-h-10 bg-white px-4" onClick={() => entree.current?.click()}>
              Remplacer
            </Bouton>
          </div>
          <input
            ref={entree}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) onFichier(f)
              e.target.value = ""
            }}
          />
        </div>
      ) : (
        <ZoneDepot accept="image/*" onFichiers={(f) => onFichier(f[0] ?? null)} titre="Dépose une image" aide="JPG, PNG ou WebP" />
      )}
      <Message erreur={erreur} aide={aide} />
    </div>
  )
}

export interface FichierExistant {
  nom: string
  href: string
}

/** Un ou plusieurs PDF : fichiers déjà en ligne, fichiers choisis (qui les remplaceront), dépôt */
export function ChoixPdf({
  label,
  existants = [],
  fichiers,
  onFichiers,
  multiple,
  requis,
  erreur,
  aide,
  className,
}: {
  label: ReactNode
  existants?: FichierExistant[]
  fichiers: File[]
  onFichiers: (f: File[]) => void
  multiple?: boolean
  requis?: boolean
  erreur?: string | null
  aide?: ReactNode
  className?: string
}) {
  const id = useId()
  const [refus, setRefus] = useState<string | null>(null)

  const ajouter = (choisis: File[]) => {
    const pdf = choisis.filter((f) => /\.pdf$/i.test(f.name))
    const valides = pdf.filter((f) => f.size <= MAX_PDF_OCTETS)
    setRefus(
      pdf.length < choisis.length
        ? "Seuls les fichiers PDF sont acceptés."
        : valides.length < pdf.length
          ? `Fichier trop lourd : ${formatTaille(MAX_PDF_OCTETS)} maximum.`
          : null,
    )
    if (valides.length) onFichiers(multiple ? [...fichiers, ...valides] : valides.slice(0, 1))
  }

  return (
    <div role="group" aria-labelledby={id} className={cn("flex min-w-0 flex-col gap-2.5", className)}>
      <Entete id={id} label={label} requis={requis} />

      {existants.length > 0 && (
        <ul className={cn("flex flex-col gap-1.5", fichiers.length > 0 && "opacity-60")}>
          {existants.map((f) => (
            <li key={f.href} className="flex min-w-0 items-center gap-2.5 rounded-xl border border-trait bg-white px-3 py-2 text-sm">
              <FileText className="size-[18px] flex-none text-bleu-fonce" strokeWidth={1.8} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate font-semibold text-encre">{f.nom}</span>
              <a
                href={f.href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 flex-none items-center gap-1.5 font-bold text-vert hover:text-surtitre"
              >
                Ouvrir
                <ExternalLink className="size-3.5" strokeWidth={2} aria-hidden="true" />
                <span className="sr-only">(nouvel onglet)</span>
              </a>
            </li>
          ))}
        </ul>
      )}

      {fichiers.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {fichiers.map((f, i) => (
            <li
              key={`${f.name}-${i}`}
              className="flex min-w-0 items-center gap-2.5 rounded-xl border border-bleu/40 bg-bleu-pale px-3 py-1.5 text-sm"
            >
              <FileText className="size-[18px] flex-none text-surtitre" strokeWidth={1.8} aria-hidden="true" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold text-encre">{f.name}</span>
                <span className="text-xs text-gris">{formatTaille(f.size)}</span>
              </span>
              <BoutonIcone icone={X} label={`Retirer ${f.name}`} onClick={() => onFichiers(fichiers.filter((_, j) => j !== i))} />
            </li>
          ))}
        </ul>
      )}
      {fichiers.length > 0 && existants.length > 0 && (
        <span className="text-[13px] font-medium text-surtitre">
          {multiple ? "Ces fichiers remplaceront" : "Ce fichier remplacera"} {existants.length > 1 ? "les fichiers actuels" : "le fichier actuel"} à
          l&apos;enregistrement.
        </span>
      )}

      {(multiple || fichiers.length === 0) && (
        <ZoneDepot
          accept="application/pdf,.pdf"
          multiple={multiple}
          onFichiers={ajouter}
          titre={existants.length ? "Dépose un nouveau PDF" : multiple ? "Dépose les PDF" : "Dépose le PDF"}
          aide={`${formatTaille(MAX_PDF_OCTETS)} maximum par fichier`}
          className="p-5"
        />
      )}
      <Message erreur={refus ?? erreur} aide={aide} />
    </div>
  )
}
