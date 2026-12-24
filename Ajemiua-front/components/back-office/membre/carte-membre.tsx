"use client"

import { useState } from "react"
import { CodeQr } from "@/components/evenements/billet"
import { useParametresPublics } from "@/hooks/use-contact"
import { formater, majuscule } from "@/lib/dates"
import { LOGO } from "@/lib/site"
import { cn } from "@/lib/utils"
import type { User } from "@/types"
import { initiales } from "../ui"

/** « oct. 2024 » */
export const moisAdhesion = (user: Pick<User, "date_joined">) =>
  formater(user.date_joined, { month: "short", year: "numeric" })

/** « 2026 – 2027 » : celle des paramètres, sinon déduite de la date (rentrée en septembre) */
function anneeUniversitaire(reglee: string | null | undefined): string {
  const [debut, fin] = (reglee ?? "").split(/\s*[-–/]\s*/)
  if (debut && fin) return `${debut} – ${fin}`
  const maintenant = new Date()
  const a = maintenant.getMonth() >= 8 ? maintenant.getFullYear() : maintenant.getFullYear() - 1
  return `${a} – ${a + 1}`
}

/** « 07 58 21 44 90 » pour un numéro ivoirien à 10 chiffres, sinon tel quel */
function telephoneLisible(numero: string | null | undefined): string {
  const chiffres = (numero ?? "").replace(/\D/g, "")
  if (chiffres.length === 10) return chiffres.replace(/(\d{2})(?=\d)/g, "$1 ")
  return numero ?? ""
}

/** Motif géométrique très léger du fond (étoile à huit branches) */
const MOTIF =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Cg fill='none' stroke='%230B4A31' stroke-width='1'%3E%3Crect x='10' y='10' width='20' height='20'/%3E%3Crect x='10' y='10' width='20' height='20' transform='rotate(45 20 20)'/%3E%3C/g%3E%3C/svg%3E\")"

/** Même motif, en blanc, sur l'onglet vert du haut */
const MOTIF_ONGLET =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='28' height='28'%3E%3Cg fill='none' stroke='%23FFFFFF' stroke-width='.8' opacity='.16'%3E%3Crect x='7' y='7' width='14' height='14'/%3E%3Crect x='7' y='7' width='14' height='14' transform='rotate(45 14 14)'/%3E%3C/g%3E%3C/svg%3E\") 0 0/4cqw 4cqw, #0B4A31"

function Ligne({ label, valeur }: { label: string; valeur?: string | null }) {
  return (
    <>
      <span className="text-[#5B6B63]">{label}</span>
      <b className="truncate font-bold text-encre">{valeur || "—"}</b>
    </>
  )
}

/**
 * Carte de membre officielle (format carte bancaire) : onglet AJEMIUA, logo et drapeau, matricule,
 * photo en arche, informations, QR code du matricule (pointage à l'entrée des événements), signature.
 * Toutes les tailles sont en cqw : la carte garde ses proportions à toutes les largeurs.
 */
export function CarteMembre({ user, className }: { user: User; className?: string }) {
  const reglages = useParametresPublics()
  const [photoKo, setPhotoKo] = useState(false)
  const nom = `${user.prenom} ${user.nom}`
  const depuis = majuscule(formater(user.date_joined, { month: "long", year: "numeric" }))
  const sexe = user.genre === "F" || user.genre === "M" ? user.genre : user.genre || null

  return (
    <div
      role="img"
      aria-label={`Carte de membre AJEMIUA de ${nom}, matricule ${user.matricule}`}
      className={cn("w-full flex-none [container-type:inline-size]", className)}
    >
      <div className="relative aspect-[1.586/1] overflow-hidden rounded-[3.6cqw] border border-bordure bg-white font-sans text-encre shadow-[0_22px_40px_-18px_rgba(11,74,49,.45),0_4px_10px_rgba(11,74,49,.12)]">
        <span aria-hidden="true" className="absolute inset-0 opacity-[.06]" style={{ backgroundImage: MOTIF }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={LOGO}
          alt=""
          className="pointer-events-none absolute left-1/2 top-[54%] size-[50cqw] -translate-x-1/2 -translate-y-1/2 object-contain opacity-[.06]"
        />

        {/* Haut : logo, onglet AJEMIUA au centre, drapeau et titre arabe */}
        <div className="relative flex h-[14cqw] items-center justify-between border-t-[.7cqw] border-vert px-[3.6cqw]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO} alt="" className="mt-[.4cqw] size-[13cqw] flex-none object-contain mix-blend-multiply" />
          <div
            className="absolute left-1/2 top-0 flex h-[10.5cqw] min-w-[52cqw] -translate-x-1/2 flex-col items-center justify-center rounded-b-[3cqw] px-[4cqw] text-center leading-[1.15] text-white shadow-[0_1cqw_2cqw_-1cqw_rgba(11,74,49,.45)]"
            style={{ background: MOTIF_ONGLET }}
          >
            <b className="text-[4.4cqw] tracking-[.16em]">AJEMIUA</b>
            <span className="whitespace-nowrap text-[1.75cqw] opacity-85">
              {reglages?.nom_complet || "Association des Jeunes Étudiants Musulmans de l'IUA"}
            </span>
          </div>
          <span className="mt-[.8cqw] flex flex-none flex-col items-end gap-[.6cqw]">
            <span
              role="img"
              aria-label="Drapeau de la Côte d'Ivoire"
              className="inline-flex h-[4cqw] w-[6cqw] overflow-hidden rounded-[.4cqw] shadow-[0_0_0_1px_#DCE5DF]"
            >
              <span className="flex-1 bg-[#F77F00]" />
              <span className="flex-1 bg-white" />
              <span className="flex-1 bg-[#009E60]" />
            </span>
            <span lang="ar" className="font-arabic text-[2.8cqw] leading-none text-vert">
              بطاقة العضوية
            </span>
          </span>
        </div>

        {/* Milieu : photo en arche, informations, QR code */}
        <div className="relative flex gap-[3.4cqw] pl-[6cqw] pr-[3.6cqw] pt-[3.2cqw]">
          <div className="flex flex-none flex-col items-center gap-[1cqw] self-start">
            {user.photo && !photoKo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.photo}
                alt=""
                onError={() => setPhotoKo(true)}
                className="h-[25cqw] w-[19cqw] rounded-[9.5cqw_9.5cqw_1.6cqw_1.6cqw] border-[.6cqw] border-vert object-cover object-[50%_20%]"
              />
            ) : (
              <span
                aria-hidden="true"
                className="inline-flex h-[25cqw] w-[19cqw] items-center justify-center rounded-[9.5cqw_9.5cqw_1.6cqw_1.6cqw] border-[.6cqw] border-vert bg-[#EEF4F0] font-serif text-[7cqw] text-vert"
              >
                {initiales(nom) || "?"}
              </span>
            )}
            <b className="text-[2.3cqw] tracking-[.1em] text-vert">MEMBRE</b>
          </div>

          <div className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] content-start gap-x-[2.6cqw] gap-y-[.75cqw] pt-[.2cqw] text-[2.5cqw] leading-[1.2]">
            <div className="col-span-full mb-[.5cqw] flex flex-col gap-[.5cqw] border-b border-bordure pb-[1.2cqw]">
              <span className="text-[2.2cqw] font-extrabold leading-none tracking-[.16em] text-[#1A8CC8]">CARTE DE MEMBRE</span>
              <b className="text-[3.6cqw] leading-none tracking-[.04em] text-vert">{user.matricule}</b>
            </div>
            <Ligne label="Prénom(s)" valeur={user.prenom} />
            <Ligne label="Nom" valeur={user.nom?.toLocaleUpperCase("fr-FR")} />
            <Ligne label="Sexe" valeur={sexe} />
            <Ligne label="Filière" valeur={user.filiere} />
            <Ligne label="Niveau" valeur={user.niveau} />
            <Ligne label="Membre depuis" valeur={depuis} />
          </div>

          <div className="flex-none self-center rounded-[1.2cqw] border border-bordure bg-white p-[.8cqw] leading-none">
            <CodeQr valeur={user.matricule} label={`QR code de la carte de membre ${user.matricule}`} className="block size-[14cqw]" />
          </div>
        </div>

        {/* Bas : signature, année universitaire, contact */}
        <div className="absolute inset-x-0 bottom-[2.6cqw] flex items-end justify-between gap-[2cqw] px-[3.6cqw] text-[2.2cqw] leading-[1.25]">
          <span className="flex w-[19cqw] flex-col items-center">
            {reglages?.nom_president && (
              <>
                <span className="text-[#5B6B63]">Le Président</span>
                <span className="whitespace-nowrap font-serif text-[3.8cqw] italic leading-none text-[#0A3A27]">{reglages.nom_president}</span>
              </>
            )}
          </span>
          <span className="flex flex-col items-center">
            <span className="text-[#5B6B63]">Année universitaire</span>
            <b className="text-[2.9cqw]">{anneeUniversitaire(reglages?.annee_universitaire)}</b>
          </span>
          <span className="flex flex-col items-end">
            <span className="text-[#5B6B63]">Contact du titulaire</span>
            <b className="text-[2.9cqw] tracking-[.02em]">{telephoneLisible(user.telephone)}</b>
          </span>
        </div>
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[1.2cqw] bg-[linear-gradient(90deg,#0B4A31_0_70%,#1A8CC8_70%_100%)]"
        />
      </div>
    </div>
  )
}
