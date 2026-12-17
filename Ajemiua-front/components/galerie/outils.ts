import { DataService } from "@/lib/api/data"
import type { GalerieMedia } from "@/types"

const url = (chemin: string) => (chemin.startsWith("/images/") ? chemin : DataService.getMediaUrl(chemin))

/** Adresse de l'image ou de la vidéo */
export function sourceMedia(m: GalerieMedia): string | null {
  const chemin = m.type === "video" ? m.video : m.image
  return chemin ? url(chemin) : null
}

export const chargerGalerie = async (): Promise<GalerieMedia[]> =>
  (await DataService.getGalerieMedia())
    .filter((m) => m.is_active !== false && sourceMedia(m))
    .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || "") || b.id - a.id)
