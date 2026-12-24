import { api, urlMedia } from "@/lib/api"
import type { GalerieMedia } from "@/types"

const url = (chemin: string) => (chemin.startsWith("/images/") ? chemin : urlMedia(chemin))

/** Adresse de l'image ou de la vidéo */
export function sourceMedia(m: GalerieMedia): string | null {
  const chemin = m.type === "video" ? m.video : m.image
  return chemin ? url(chemin) : null
}

/** Catégories proposées au bureau, et filtres de la galerie publique */
export const CATEGORIES_GALERIE = ["Remises de diplômes", "Conférences", "Solidarité", "Vie des sœurs", "Vie des frères", "Culturel"]

/** 402 → « 6:42 » */
export function dureeVideo(secondes?: number | null): string | null {
  if (secondes == null || !Number.isFinite(secondes)) return null
  const s = Math.round(secondes)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = String(s % 60).padStart(2, "0")
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`
}

/** Durée d'une vidéo choisie sur l'appareil, lue par le navigateur (null si illisible) */
export function lireDureeVideo(fichier: File): Promise<number | null> {
  return new Promise((resoudre) => {
    const video = document.createElement("video")
    const adresse = URL.createObjectURL(fichier)
    const finir = (valeur: number | null) => {
      URL.revokeObjectURL(adresse)
      resoudre(valeur)
    }
    video.preload = "metadata"
    video.onloadedmetadata = () => finir(Number.isFinite(video.duration) ? Math.round(video.duration) : null)
    video.onerror = () => finir(null)
    video.src = adresse
  })
}

/** Date affichée d'un média : celle de la prise de vue, sinon celle de l'envoi */
export const dateMedia = (m: GalerieMedia): string => m.date_prise || (m.created_at || "").slice(0, 10)

export interface Album {
  nom: string
  medias: GalerieMedia[]
  couverture: GalerieMedia
  photos: number
  videos: number
  /** date la plus récente de l'album (YYYY-MM-DD) */
  date: string
  aLaUne: boolean
}

/** Albums = médias regroupés par nom d'album, du plus récent au plus ancien */
export function albumsDe(medias: GalerieMedia[]): Album[] {
  const groupes = new Map<string, GalerieMedia[]>()
  for (const m of medias) {
    const nom = m.album?.trim()
    if (!nom) continue
    groupes.set(nom, [...(groupes.get(nom) ?? []), m])
  }
  return [...groupes.entries()]
    .map(([nom, liste]) => ({
      nom,
      medias: liste,
      couverture: liste.find((m) => m.a_la_une && m.type === "photo") ?? liste.find((m) => m.type === "photo") ?? liste[0],
      photos: liste.filter((m) => m.type === "photo").length,
      videos: liste.filter((m) => m.type === "video").length,
      date: liste.map(dateMedia).sort().at(-1) ?? "",
      aLaUne: liste.some((m) => m.a_la_une),
    }))
    .sort((a, b) => b.date.localeCompare(a.date))
}

export const chargerGalerie = async (): Promise<GalerieMedia[]> =>
  (await api.galerie.listerPublic())
    .filter((m) => m.is_active !== false && sourceMedia(m))
    .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || "") || b.id - a.id)
