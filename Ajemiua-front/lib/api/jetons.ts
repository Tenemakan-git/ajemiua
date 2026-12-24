/**
 * Stockage de la session dans le navigateur : jetons JWT et copie de l'utilisateur.
 * Seuls le client HTTP et le module d'authentification l'utilisent.
 */
import type { User } from "@/types"

const ACCES = "access_token"
const RAFRAICHISSEMENT = "refresh_token"
const UTILISATEUR = "user"

/** « non » : la personne n'a pas coché « Rester connecté » (session effacée à la fermeture du navigateur) */
const PERSISTANTE = "session_persistante"

const navigateur = () => typeof window !== "undefined"
/** Là où vit la session : sessionStorage si « Rester connecté » n'est pas coché, sinon localStorage */
const zone = (): Storage => (localStorage.getItem(PERSISTANTE) === "non" ? sessionStorage : localStorage)

export const jetons = {
  acces: (): string | null => (navigateur() ? zone().getItem(ACCES) : null),
  rafraichissement: (): string | null => (navigateur() ? zone().getItem(RAFRAICHISSEMENT) : null),
  /** À la connexion : garder la session après la fermeture du navigateur, ou non */
  memoriser(rester: boolean) {
    if (!navigateur()) return
    jetons.effacer()
    if (rester) localStorage.removeItem(PERSISTANTE)
    else localStorage.setItem(PERSISTANTE, "non")
  },
  enregistrer(acces: string, rafraichissement: string) {
    if (!navigateur()) return
    zone().setItem(ACCES, acces)
    zone().setItem(RAFRAICHISSEMENT, rafraichissement)
  },
  effacer() {
    if (!navigateur()) return
    for (const s of [localStorage, sessionStorage]) {
      s.removeItem(ACCES)
      s.removeItem(RAFRAICHISSEMENT)
      s.removeItem(UTILISATEUR)
    }
  },
}

export const utilisateurStocke = {
  lire(): User | null {
    if (!navigateur()) return null
    try {
      const brut = zone().getItem(UTILISATEUR)
      return brut ? (JSON.parse(brut) as User) : null
    } catch {
      return null
    }
  },
  ecrire(user: User) {
    if (navigateur()) zone().setItem(UTILISATEUR, JSON.stringify(user))
  },
  completer(partiel: Partial<User>) {
    const actuel = utilisateurStocke.lire()
    if (actuel) utilisateurStocke.ecrire({ ...actuel, ...partiel })
  },
}
