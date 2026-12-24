/** Chiffres du tableau de bord */
import { http } from "./client"

export interface StatistiquesBureau {
  members_active: number
  events: number
  resources: number
  /** inscrits des 30 derniers jours / membres actifs, en % */
  engagement_pct: number
}

export const statistiques = {
  tableauDeBord: () => http.get<StatistiquesBureau>("/api/dashboard-stats/", { auth: "oui" }),
}
