import { api, urlMedia } from "@/lib/api"
import type { GalerieMedia } from "@/types"

const url = (chemin: string) => (chemin.startsWith("/images/") ? chemin : urlMedia(chemin))

/** Adresse de l'image ou de la vidéo */
export function sourceMedia(m: GalerieMedia): string | null {
  const chemin = m.type === "video" ? m.video : m.image
  return chemin ? url(chemin) : null
}

export const chargerGalerie = async (): Promise<GalerieMedia[]> =>
  (await api.galerie.listerPublic())
    .filter((m) => m.is_active !== false && sourceMedia(m))
    .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || "") || b.id - a.id)
