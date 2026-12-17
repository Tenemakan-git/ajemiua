import { DataService } from "@/lib/api/data"
import { debutEvenement } from "@/lib/evenements"
import type { Evenement } from "@/types"

/** Image de l'événement (photo du site, URL complète ou chemin de l'API) */
export const imageEvenement = (e: Evenement): string | null => {
  if (!e.media) return null
  return e.media.startsWith("/images/") ? e.media : DataService.getMediaUrl(e.media)
}

export const urlPartage = (e: Evenement) => `${window.location.origin}/evenements#evt-${e.id}`

/** Partage natif si possible (avec l'affiche), sinon copie du lien. Renvoie "copie" si le lien a été copié. */
export async function partagerEvenement(e: Evenement): Promise<"partage" | "copie" | "echec"> {
  const url = urlPartage(e)
  const titre = e.titre || "Événement"
  const texte = (e.description || "").trim()
  if (typeof navigator !== "undefined" && "share" in navigator) {
    const donnees: ShareData = { title: titre, text: texte ? `${titre}\n\n${texte}` : titre, url }
    try {
      const image = imageEvenement(e)
      if (image && typeof navigator.canShare === "function") {
        try {
          const blob = await (await fetch(image)).blob()
          const fichier = new File([blob], "evenement.jpg", { type: blob.type || "image/jpeg" })
          const avecImage: ShareData = { ...donnees, files: [fichier] }
          if (navigator.canShare(avecImage)) {
            await navigator.share(avecImage)
            return "partage"
          }
        } catch {
          // pas d'image : on partage sans
        }
      }
      await navigator.share(donnees)
      return "partage"
    } catch (err) {
      // annulé par le visiteur : rien à faire
      if (err instanceof DOMException && err.name === "AbortError") return "partage"
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    return "copie"
  } catch {
    return "echec"
  }
}

const formatIcs = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")
const echapperIcs = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n")

/** Télécharge un fichier .ics que le téléphone ou l'ordinateur ouvre dans son agenda */
export function ajouterAgenda(e: Evenement) {
  const lignes = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AJEMIUA//Evenements//FR", "BEGIN:VEVENT"]
  lignes.push(`UID:evenement-${e.id}@ajemiua`, `DTSTAMP:${formatIcs(new Date())}`)
  if (e.date_debut) {
    const debut = new Date(e.date_debut)
    const fin = e.date_fin ? new Date(e.date_fin) : new Date(debut.getTime() + 2 * 3600_000)
    lignes.push(`DTSTART:${formatIcs(debut)}`, `DTEND:${formatIcs(fin)}`)
  } else {
    const jour = debutEvenement(e).slice(0, 10).replace(/-/g, "")
    lignes.push(`DTSTART;VALUE=DATE:${jour}`)
  }
  lignes.push(`SUMMARY:${echapperIcs(e.titre)}`)
  const lieu = [e.lieu_nom, e.lieu_adresse].filter(Boolean).join(", ")
  if (lieu) lignes.push(`LOCATION:${echapperIcs(lieu)}`)
  lignes.push(`DESCRIPTION:${echapperIcs([e.description, urlPartage(e)].filter(Boolean).join("\n\n"))}`)
  lignes.push(`URL:${urlPartage(e)}`, "END:VEVENT", "END:VCALENDAR")

  const blob = new Blob([lignes.join("\r\n")], { type: "text/calendar;charset=utf-8" })
  const lien = document.createElement("a")
  lien.href = URL.createObjectURL(blob)
  lien.download = `ajemiua-evenement-${e.id}.ics`
  document.body.appendChild(lien)
  lien.click()
  lien.remove()
  setTimeout(() => URL.revokeObjectURL(lien.href), 1000)
}

export interface Support {
  titre: string
  detail: string
  url: string
  lien: boolean
}

/** PDF et liens joints à un événement */
export function supportsEvenement(e: Evenement): Support[] {
  const supports: Support[] = []
  if (e.type_resource === "lien" && e.lien_resource) {
    supports.push({ titre: e.titre, detail: "Lien", url: e.lien_resource, lien: true })
  }
  const pdfs = e.pdfs ?? []
  pdfs.forEach((p, i) =>
    supports.push({
      titre: pdfs.length > 1 ? `${e.titre} · document ${i + 1}` : `${e.titre} · PDF`,
      detail: "PDF",
      url: DataService.getMediaUrl(p.fichier_url || p.fichier),
      lien: false,
    }),
  )
  if (!pdfs.length && (e.fichier_resource_url || e.fichier_resource)) {
    supports.push({
      titre: `${e.titre} · PDF`,
      detail: "PDF",
      url: DataService.getMediaUrl((e.fichier_resource_url || e.fichier_resource) as string),
      lien: false,
    })
  }
  return supports
}

export const lienCarte = (e: Evenement): string | null => {
  if (e.lieu_lat && e.lieu_lng) return `https://www.google.com/maps/search/?api=1&query=${e.lieu_lat},${e.lieu_lng}`
  if (e.lieu_adresse) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.lieu_adresse)}`
  return null
}
