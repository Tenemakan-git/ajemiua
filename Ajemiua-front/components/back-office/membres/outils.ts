/**
 * Petits utilitaires de l'écran Membres (rôles, statut, exports).
 */
import { majuscule } from "@/lib/dates"
import type { Role, User } from "@/types"
import type { Ton } from "@/components/back-office/ui"

export const MATRICULE_SYSTEME = "ADMIN001"
export const MOT_DE_PASSE_DEFAUT = "Etudiant123"

/** Membre créé par l'API : profil + identifiants de départ */
export interface MembreCree {
  user: User
  credentials: { matricule: string; password: string }
}

export const nomComplet = (u: Pick<User, "prenom" | "nom">) => `${u.prenom ?? ""} ${u.nom ?? ""}`.trim()

/** Rôles d'un membre (l'API renvoie des objets ; d'anciens formats renvoyaient des identifiants) */
export function rolesDe(u: User, tous: Role[] = []): Role[] {
  return (u.roles ?? [])
    .map((r) => (typeof r === "number" ? tous.find((x) => x.id === r) : r))
    .filter((r): r is Role => !!r)
}

export const libelleRole = (type: string) => majuscule(type.trim())

export function tonRole(type: string): Ton {
  const t = type.trim().toLowerCase()
  if (t === "admin") return "or"
  if (t === "étudiant" || t === "etudiant" || t === "membre") return "gris"
  return "bleu"
}

export const GENRES = [
  { valeur: "M", label: "Homme" },
  { valeur: "F", label: "Femme" },
] as const

/** Modèle de fichier d'import : seulement l'en-tête, rien à effacer avant l'envoi */
export function telechargerModeleImport() {
  const contenu = "﻿nom,prenom,telephone,filiere,niveau,genre,matricule\n"
  const url = URL.createObjectURL(new Blob([contenu], { type: "text/csv;charset=utf-8" }))
  const lien = document.createElement("a")
  lien.href = url
  lien.download = "modele-import-membres.csv"
  lien.click()
  URL.revokeObjectURL(url)
}

const dateFichier = () => new Date().toISOString().slice(0, 10)
const VERT_PDF: [number, number, number] = [11, 74, 49]

/** Liste des membres affichés, en PDF paysage */
export async function exporterMembresPdf(membres: User[], titre: string) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")])
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" })
  doc.setFontSize(16)
  doc.text(`AJEMIUA · ${titre}`, 40, 48)
  doc.setFontSize(10)
  doc.text(`${membres.length} membre${membres.length > 1 ? "s" : ""} · ${new Date().toLocaleString("fr-FR")}`, 40, 66)
  autoTable(doc, {
    startY: 84,
    head: [["Matricule", "Nom", "Prénom", "Filière", "Téléphone", "Rôles", "Compte", "Mot de passe"]],
    body: membres.map((u) => [
      u.matricule,
      u.nom,
      u.prenom,
      u.filiere || "",
      u.telephone || "",
      rolesDe(u).map((r) => libelleRole(r.type)).join(", "),
      u.is_member ? "Actif" : "Désactivé",
      u.password_changed ? "Changé" : "À changer",
    ]),
    styles: { fontSize: 9, cellPadding: 5, overflow: "linebreak" },
    headStyles: { fillColor: VERT_PDF },
    alternateRowStyles: { fillColor: [246, 249, 247] },
    margin: { left: 40, right: 40 },
  })
  doc.save(`membres-ajemiua-${dateFichier()}.pdf`)
}

/** Identifiants de départ des membres créés (à remettre aux intéressés) */
export async function exporterAccesPdf(crees: MembreCree[]) {
  if (!crees.length) return
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")])
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" })
  doc.setFontSize(16)
  doc.text("AJEMIUA · Accès de départ des nouveaux membres", 40, 48)
  doc.setFontSize(10)
  doc.text(`Date : ${new Date().toLocaleString("fr-FR")}`, 40, 66)
  doc.text(`Connexion : ${window.location.origin}/authentification/login (mot de passe à changer à la 1re connexion)`, 40, 82)
  autoTable(doc, {
    startY: 100,
    head: [["Nom", "Prénom", "Téléphone", "Filière", "Matricule", "Mot de passe"]],
    body: crees.map(({ user: u, credentials: c }) => [
      u.nom || "",
      u.prenom || "",
      u.telephone || "",
      u.filiere || "",
      c?.matricule || u.matricule || "",
      c?.password || "",
    ]),
    styles: { fontSize: 9, cellPadding: 6, overflow: "linebreak" },
    headStyles: { fillColor: VERT_PDF },
    alternateRowStyles: { fillColor: [246, 249, 247] },
    margin: { left: 40, right: 40 },
  })
  doc.save(`acces-membres-${dateFichier()}.pdf`)
}
