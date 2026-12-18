/**
 * Stockage de la session dans le navigateur : jetons JWT et copie de l'utilisateur.
 * Seuls le client HTTP et le module d'authentification l'utilisent.
 */
import type { User } from "@/types"

const ACCES = "access_token"
const RAFRAICHISSEMENT = "refresh_token"
const UTILISATEUR = "user"

const navigateur = () => typeof window !== "undefined"

export const jetons = {
  acces: (): string | null => (navigateur() ? localStorage.getItem(ACCES) : null),
  rafraichissement: (): string | null => (navigateur() ? localStorage.getItem(RAFRAICHISSEMENT) : null),
  enregistrer(acces: string, rafraichissement: string) {
    if (!navigateur()) return
    localStorage.setItem(ACCES, acces)
    localStorage.setItem(RAFRAICHISSEMENT, rafraichissement)
  },
  effacer() {
    if (!navigateur()) return
    localStorage.removeItem(ACCES)
    localStorage.removeItem(RAFRAICHISSEMENT)
    localStorage.removeItem(UTILISATEUR)
  },
}

export const utilisateurStocke = {
  lire(): User | null {
    if (!navigateur()) return null
    try {
      const brut = localStorage.getItem(UTILISATEUR)
      return brut ? (JSON.parse(brut) as User) : null
    } catch {
      return null
    }
  },
  ecrire(user: User) {
    if (navigateur()) localStorage.setItem(UTILISATEUR, JSON.stringify(user))
  },
  completer(partiel: Partial<User>) {
    const actuel = utilisateurStocke.lire()
    if (actuel) utilisateurStocke.ecrire({ ...actuel, ...partiel })
  },
}
