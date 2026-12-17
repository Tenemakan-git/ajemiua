import type { RessourceIslamique } from "@/types"
import { DataService } from "@/lib/api/data"

export type Categorie = NonNullable<RessourceIslamique["categorie"]>

export const CATEGORIES: Record<Categorie, { nom: string; arabe: string }> = {
  coran: { nom: "Coran", arabe: "القرآن" },
  tajwid: { nom: "Tajwid", arabe: "التجويد" },
  hadith: { nom: "Hadith", arabe: "الحديث" },
  fiqh: { nom: "Fiqh", arabe: "الفقه" },
  aqida: { nom: "Aqida", arabe: "العقيدة" },
  general: { nom: "Général", arabe: "عام" },
}

export const nomCategorie = (c?: Categorie) => CATEGORIES[c ?? "general"]?.nom ?? "Général"

/** La bibliothèque ne propose que des PDF à télécharger, les ressources mises en avant d'abord */
export async function chargerRessources(): Promise<RessourceIslamique[]> {
  const toutes = await DataService.getRessourcesIslamiques()
  return toutes
    .filter((r) => r.type === "pdf" && (!r.statut || r.statut === "publie"))
    .sort((a, b) => Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured)) || b.id - a.id)
}
