import { FUSEAU, formater } from "@/lib/dates"
import { estPasse } from "@/lib/evenements"
import type { Evenement, InscriptionEvenement } from "@/types"
import type { Ton } from "../ui"

/** Limites imposées par l'API (src/content/evenements.controller.ts) */
export const MAX_TITRE = 30
export const MAX_TYPE = 20
export const MAX_LIEU_NOM = 100
export const MAX_LIEU_ADRESSE = 255
export const MAX_FICHIER = 10 * 1024 * 1024
export const EXTENSIONS_SUPPORT = [".pdf", ".docx", ".pptx"]

export const TYPES_SUGGERES = ["Conférence", "Cours", "Culture", "Halaqa", "Intégration", "Solidarité", "Sortie"]
export const FUSEAUX_SUGGERES = [FUSEAU, "UTC", "Europe/Paris"]

export type Ressource = "aucune" | "lien" | "pdf"

/** Valeurs du formulaire, telles que saisies */
export interface ValeursEvenement {
  titre: string
  description: string
  type: string
  /** AAAA-MM-JJTHH:mm, dans le fuseau `timezone` */
  date_debut: string
  date_fin: string
  timezone: string
  lieu_nom: string
  lieu_adresse: string
  archive: boolean
  membres: boolean
  ressource: Ressource
  lien_resource: string
  /** Inscriptions ouvertes sur le site */
  ouvertes: boolean
  /** Limiter le nombre de places */
  limiter: boolean
  places: string
  /** Prévenir les membres par notification à la publication */
  notifier: boolean
  /** Programmer la mise en ligne */
  programmer: boolean
  /** AAAA-MM-JJTHH:mm, heure d'Abidjan */
  programme_le: string
}

function fuseauValide(tz?: string | null): string {
  if (!tz) return FUSEAU
  try {
    new Intl.DateTimeFormat("fr-FR", { timeZone: tz })
    return tz
  } catch {
    return FUSEAU
  }
}

/** ISO → valeur d'un champ datetime-local, dans le fuseau de l'événement */
export function versSaisie(iso?: string | null, tz?: string | null): string {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const parties = new Intl.DateTimeFormat("en-CA", {
    timeZone: fuseauValide(tz),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d)
  const p = (t: string) => parties.find((x) => x.type === t)?.value ?? "00"
  return `${p("year")}-${p("month")}-${p("day")}T${p("hour")}:${p("minute")}`
}

export function valeursInitiales(e?: Evenement | null): ValeursEvenement {
  const tz = e?.timezone || FUSEAU
  return {
    titre: e?.titre ?? "",
    description: e?.description ?? "",
    type: e?.type ?? "",
    date_debut: e ? versSaisie(e.date_debut, tz) || (e.date ? `${e.date}T00:00` : "") : "",
    date_fin: e ? versSaisie(e.date_fin, tz) : "",
    timezone: tz,
    lieu_nom: e?.lieu_nom ?? "",
    lieu_adresse: e?.lieu_adresse ?? "",
    archive: e ? e.statut === "archive" && !estPasse(e) : false,
    membres: e?.visibilite === "membres",
    ressource: e?.type_resource === "lien" ? "lien" : e?.type_resource === "pdf" ? "pdf" : "aucune",
    lien_resource: e?.lien_resource ?? "",
    ouvertes: e?.inscriptions_ouvertes !== false,
    limiter: !!e?.places,
    places: e?.places ? String(e.places) : "",
    notifier: true,
    programmer: estProgramme(e),
    programme_le: estProgramme(e) ? versSaisie(e?.programme_le, FUSEAU) : "",
  }
}

/** Publié, mais sa mise en ligne est programmée plus tard (actualités et événements) */
export const estProgramme = (c?: { statut?: string; programme_le?: string | null } | null) =>
  !!c?.programme_le && c.statut !== "brouillon" && new Date(c.programme_le).getTime() > Date.now()

/** « 20 déc. à 08:00 » */
export const dateProgrammee = (iso?: string | null) =>
  iso ? `${formater(iso, { day: "numeric", month: "short" })} à ${formater(iso, { hour: "2-digit", minute: "2-digit" })}` : ""

export const estBrouillon = (e?: Evenement | null) => e?.statut === "brouillon"

export const extension = (nom: string) => {
  const i = nom.lastIndexOf(".")
  return i >= 0 ? nom.slice(i).toLowerCase() : ""
}

export function tailleLisible(octets: number): string {
  if (octets < 1024 * 1024) return `${Math.max(1, Math.round(octets / 1024))} Ko`
  return `${(octets / 1024 / 1024).toFixed(1).replace(".", ",")} Mo`
}

/** Où en est l'événement, pour l'étiquette des listes */
export function etatEvenement(e: Evenement): { label: string; ton: Ton } {
  if (e.statut === "brouillon") return { label: "Brouillon", ton: "gris" }
  if (estPasse(e)) return { label: "Terminé", ton: "gris" }
  if (e.statut === "archive") return { label: "Archivé", ton: "or" }
  if (estProgramme(e)) return { label: `Programmé le ${dateProgrammee(e.programme_le)}`, ton: "or" }
  if (e.visibilite === "membres") return { label: "Masqué du site", ton: "gris" }
  return { label: "En ligne", ton: "ok" }
}

/** Visible sur le site public (même règle que l'API) */
export const estEnLigne = (e: Evenement) =>
  !estPasse(e) && !estProgramme(e) && e.statut !== "archive" && e.statut !== "brouillon" && e.visibilite !== "membres"

/* ------------------------------------------------------------------ inscrits */

export const nomInscrit = (i: InscriptionEvenement) => i.user_display || i.nom_complet || "Invité"
export const telephoneInscrit = (i: InscriptionEvenement) => i.telephone || i.user_telephone || ""

/** 17/12 · 14:32 */
export const dateInscription = (iso?: string) =>
  iso ? `${formater(iso, { day: "2-digit", month: "2-digit" })} · ${formater(iso, { hour: "2-digit", minute: "2-digit" })}` : ""

function celluleCsv(valeur: string): string {
  // Évite qu'un tableur interprète la cellule comme une formule
  const sure = /^[=+\-@\t\r]/.test(valeur) ? `'${valeur}` : valeur
  return /[";\n\r]/.test(sure) ? `"${sure.replace(/"/g, '""')}"` : sure
}

/** Télécharge la liste des inscrits au format CSV (séparateur « ; », lisible par Excel) */
export function exporterInscritsCsv(inscrits: InscriptionEvenement[], titre: string) {
  const entete = ["Nom", "Statut", "Matricule", "E-mail", "Téléphone", "Présence", "Code du billet", "Inscrit le"]
  const lignes = inscrits.map((i) => [
    nomInscrit(i),
    i.user ? "Membre" : "Invité",
    i.user_matricule || "",
    i.email || "",
    telephoneInscrit(i),
    i.presence === "present" ? "Présent" : i.presence === "absent" ? "Absent" : "",
    i.code || "",
    i.created_at ? `${formater(i.created_at, { day: "2-digit", month: "2-digit", year: "numeric" })} ${formater(i.created_at, { hour: "2-digit", minute: "2-digit" })}` : "",
  ])
  const csv = [entete, ...lignes].map((l) => l.map(celluleCsv).join(";")).join("\r\n")
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const lien = document.createElement("a")
  const nom = titre
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  lien.href = url
  lien.download = `inscrits-${nom || "evenement"}.csv`
  document.body.appendChild(lien)
  lien.click()
  lien.remove()
  URL.revokeObjectURL(url)
}
