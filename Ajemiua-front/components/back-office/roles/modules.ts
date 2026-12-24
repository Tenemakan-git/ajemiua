import {
  Archive,
  BookOpen,
  CalendarDays,
  Clock,
  Images,
  History,
  KeyRound,
  MapPin,
  MessageSquareQuote,
  Newspaper,
  Settings,
  Shield,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react"
import type { Permission } from "@/types"

/** Actions CRUD des codes `module:action`, dans l'ordre des colonnes de la matrice */
export const ACTIONS = [
  { cle: "read", label: "Voir" },
  { cle: "create", label: "Créer" },
  { cle: "update", label: "Modifier" },
  { cle: "delete", label: "Supprimer" },
] as const
export type Action = (typeof ACTIONS)[number]["cle"]

/** Ordre et icônes des modules connus (codes créés par RbacService.seed côté API) */
const MODULES: { cle: string; label: string; icone: LucideIcon }[] = [
  { cle: "members", label: "Membres", icone: Users },
  { cle: "events", label: "Événements", icone: CalendarDays },
  { cle: "news", label: "Actualités", icone: Newspaper },
  { cle: "galerie", label: "Galerie", icone: Images },
  { cle: "resources", label: "Bibliothèque", icone: BookOpen },
  { cle: "reminders", label: "Rappels", icone: MessageSquareQuote },
  { cle: "prayer_times", label: "Horaires de prière", icone: Clock },
  { cle: "prayer_spaces", label: "Espaces de prière", icone: MapPin },
  { cle: "archives", label: "Archives", icone: Archive },
  { cle: "roles", label: "Rôles", icone: ShieldCheck },
  { cle: "permissions", label: "Permissions", icone: KeyRound },
  { cle: "settings", label: "Paramètres", icone: Settings },
  { cle: "journal", label: "Journal d'activité", icone: History },
]

export interface LigneModule {
  cle: string
  label: string
  icone: LucideIcon
  actions: Partial<Record<Action, Permission>>
}

const estAction = (v: string): v is Action => ACTIONS.some((a) => a.cle === v)

/** « Membres — Lire » → « Membres » */
const prefixeLibelle = (p: Permission) => p.label.split(" — ")[0]?.trim() || p.code.split(":")[0]

/**
 * Range les permissions en lignes de matrice (un module, quatre actions) ;
 * les codes hors CRUD (ex. `push:send`) vont dans `autres`.
 */
export function regrouper(permissions: Permission[]): { modules: LigneModule[]; autres: Permission[] } {
  const lignes = new Map<string, LigneModule>()
  const autres: Permission[] = []
  for (const p of permissions) {
    const [module, action] = p.code.split(":")
    if (!module || !action || !estAction(action)) {
      autres.push(p)
      continue
    }
    let ligne = lignes.get(module)
    if (!ligne) {
      const connu = MODULES.find((m) => m.cle === module)
      ligne = { cle: module, label: connu?.label ?? prefixeLibelle(p), icone: connu?.icone ?? Shield, actions: {} }
      lignes.set(module, ligne)
    }
    ligne.actions[action] = p
  }
  const rang = (cle: string) => {
    const i = MODULES.findIndex((m) => m.cle === cle)
    return i < 0 ? MODULES.length : i
  }
  const modules = [...lignes.values()].sort((a, b) => rang(a.cle) - rang(b.cle) || a.label.localeCompare(b.label, "fr"))
  autres.sort((a, b) => a.label.localeCompare(b.label, "fr"))
  return { modules, autres }
}

/** Le rôle `admin` a toutes les permissions et ne peut être ni renommé ni supprimé (règle de l'API) */
export const estAdmin = (type?: string) => type === "admin"
