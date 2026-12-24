/** URL complète d'un fichier servi par l'API (images, PDF…). Les images du site (/images/…) restent telles quelles. */
import { API_BASE_URL } from "./client"

export function urlMedia(chemin: string | null | undefined): string {
  if (!chemin) return "/placeholder.svg"
  if (/^(https?:|blob:|data:)/.test(chemin) || chemin.startsWith("/images/")) return chemin
  let c = chemin.trim()
  if (!c.startsWith("/")) c = `/${c}`
  if (!c.startsWith("/media/")) c = `/media${c}`
  return `${API_BASE_URL}${c}`
}
