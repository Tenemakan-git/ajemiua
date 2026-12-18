/** Journal d'activité du bureau (/api/journal/) — permission journal:read */
import type { LigneJournal } from "@/types"
import { http } from "./client"

export interface PageJournal {
  total: number
  page: number
  pages: number
  resultats: LigneJournal[]
}

export const PAGE_JOURNAL_VIDE: PageJournal = { total: 0, page: 1, pages: 1, resultats: [] }

export const journal = {
  lister: (filtres: { page?: number; module?: string } = {}) =>
    http.get<PageJournal>("/api/journal/", {
      auth: "oui",
      params: filtres,
      messageParDefaut: "Impossible de charger le journal.",
    }),
}
