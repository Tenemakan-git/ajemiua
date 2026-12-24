/** Session et compte du membre connecté */
import type { AuthResponse, LoginCredentials, RegisterData, RegisterResponse, User } from "@/types"
import { http, rafraichirJeton } from "./client"
import { jetons, utilisateurStocke } from "./jetons"

/** Champs qu'un membre peut modifier lui-même (PATCH /user/) */
export type ModificationProfil = Partial<Pick<User, "nom" | "prenom" | "telephone" | "email">>

/** Réponse de /login/ → utilisateur complet */
function versUtilisateur(r: AuthResponse): User {
  return {
    id: r.id!,
    matricule: r.matricule!,
    nom: r.nom!,
    prenom: r.prenom!,
    filiere: r.filiere,
    genre: r.genre,
    telephone: r.telephone!,
    email: r.email,
    date_joined: r.date_joined!,
    is_member: r.is_member ?? true,
    is_admin: r.is_admin ?? false,
    is_active: r.is_active ?? true,
    is_staff: r.is_staff ?? false,
    password_changed: r.password_change_required === true ? false : r.password_changed,
    roles: (r as { roles?: User["roles"] }).roles,
  }
}

export const auth = {
  /** Connexion par matricule : enregistre la session et renvoie l'utilisateur */
  async connexion(identifiants: LoginCredentials, rester = true): Promise<User> {
    const r = await http.post<AuthResponse>("/login/", identifiants, { auth: "non", messageParDefaut: "Identifiants incorrects." })
    if (!r.tokens) throw new Error("Réponse de connexion inattendue.")
    jetons.memoriser(rester)
    jetons.enregistrer(r.tokens.access, r.tokens.refresh)
    const user = versUtilisateur(r)
    utilisateurStocke.ecrire(user)
    return user
  },

  /** Déconnexion : prévient l'API (sans bloquer) puis efface la session locale */
  async deconnexion(): Promise<void> {
    const refresh = jetons.rafraichissement()
    if (refresh) await http.post("/logout/", { refresh }).catch(() => undefined)
    jetons.effacer()
  },

  /** Utilisateur connecté, à jour depuis l'API (la copie locale est rafraîchie) */
  async moi(): Promise<User> {
    const u = await http.get<User>("/user/", { auth: "oui" })
    const complet: User = {
      ...u,
      is_member: u.is_member ?? false,
      is_admin: u.is_admin ?? false,
      is_active: u.is_active ?? true,
      is_staff: u.is_staff ?? false,
    }
    utilisateurStocke.ecrire(complet)
    return complet
  },

  /** Met à jour nom, prénom ou téléphone du membre connecté */
  async modifierProfil(donnees: ModificationProfil): Promise<User> {
    const u = await http.patch<User>("/user/", donnees, { auth: "oui", messageParDefaut: "Impossible d'enregistrer tes informations." })
    utilisateurStocke.completer(u)
    return u
  },

  /** Photo de profil du membre connecté */
  async changerPhoto(photo: File): Promise<User> {
    const corps = new FormData()
    corps.append("photo", photo)
    const u = await http.post<User>("/user/photo/", corps, { auth: "oui", messageParDefaut: "L'envoi de la photo a échoué." })
    utilisateurStocke.completer(u)
    return u
  },

  async retirerPhoto(): Promise<User> {
    const u = await http.delete<User>("/user/photo/", { auth: "oui", messageParDefaut: "Impossible de retirer la photo." })
    utilisateurStocke.completer(u)
    return u
  },

  /** Codes de permission du membre connecté (vide pour un simple membre) */
  async mesPermissions(): Promise<string[]> {
    const codes = await http.get<string[]>("/user/permissions/", { auth: "oui" })
    return Array.isArray(codes) ? codes : []
  },

  async changerMotDePasse(donnees: { old_password: string; new_password: string }): Promise<{ message: string }> {
    const r = await http.post<{ message: string }>("/change-password/", donnees, {
      auth: "oui",
      messageParDefaut: "Le changement de mot de passe a échoué.",
    })
    utilisateurStocke.completer({ password_changed: true })
    return r
  },

  /** Ancienne inscription publique (désactivée côté produit, gardée pour la page register) */
  inscription: (donnees: RegisterData) => http.post<RegisterResponse>("/register/", donnees, { auth: "non" }),

  rafraichirJeton,
  estConnecte: () => !!jetons.acces(),
  utilisateurStocke: () => utilisateurStocke.lire(),
}

/**
 * Où envoyer quelqu'un qui vient de se connecter :
 * changement de mot de passe d'abord, puis l'espace bureau s'il a des droits, sinon Mon espace.
 */
export async function destinationApresConnexion(user: Pick<User, "is_admin" | "password_changed">): Promise<string> {
  if (user.password_changed === false) return "/authentification/change-password"
  if (user.is_admin) return "/dashboard"
  const codes = await auth.mesPermissions().catch(() => [])
  return codes.length > 0 ? "/dashboard" : "/profil"
}
