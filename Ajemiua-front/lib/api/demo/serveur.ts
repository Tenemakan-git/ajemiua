/**
 * Faux serveur du mode démo (NEXT_PUBLIC_DEMO=1) : répond aux mêmes chemins que l'API NestJS,
 * sans aucun appel réseau. Les modifications sont gardées dans le navigateur (localStorage),
 * « Réinitialiser la démo » efface tout. Chargé seulement en mode démo.
 */
import type { Evenement, InscriptionEvenement, User } from "@/types"
import type { OptionsRequete } from "../client"
import { ErreurApi } from "../erreurs"
import { jetons } from "../jetons"
import { COMPTES_DEMO, CODES_PERMISSION, etatInitial, VERSION_DEMO, type Compte, type Etat } from "./donnees"

const CLE = "ajemiua_demo"
const navigateur = () => typeof window !== "undefined"

let etat: Etat | null = null

function lire(): Etat {
  if (etat) return etat
  if (navigateur()) {
    try {
      const brut = localStorage.getItem(CLE)
      const lu = brut ? (JSON.parse(brut) as Etat) : null
      if (lu && lu.version === VERSION_DEMO) return (etat = lu)
    } catch {
      /* données illisibles : on repart des données de départ */
    }
  }
  return (etat = etatInitial())
}

function sauver() {
  if (!navigateur() || !etat) return
  try {
    localStorage.setItem(CLE, JSON.stringify(etat))
  } catch {
    /* stockage plein : les changements restent en mémoire jusqu'au rechargement */
  }
}

/** Remet la démo dans son état de départ */
export function reinitialiserDemo() {
  etat = etatInitial()
  if (navigateur()) localStorage.removeItem(CLE)
}

export { COMPTES_DEMO }

/* ------------------------------------------------------------------ outils */

const erreur = (statut: number, message: string, champs: Record<string, string> = {}) =>
  new ErreurApi(statut, message, champs)
const introuvable = () => erreur(404, "Élément introuvable.")
const interdit = () => erreur(403, "Tu n'as pas la permission de faire cette action.")
const indisponible = (quoi: string) => erreur(400, `${quoi} : indisponible en mode démo.`)

const nouvelId = () => {
  const e = lire()
  return e.prochainId++
}

const CHAMPS_NOMBRE = new Set(["places", "duree", "capacity", "duree_secondes", "evenement", "user", "role", "permission"])
const CHAMPS_FICHIER = new Set(["media", "image", "video", "photo", "image_couverture", "fichier"])

/** Corps JSON ou FormData → objet simple (les fichiers deviennent des adresses locales du navigateur) */
function lireCorps(corps: unknown): Record<string, unknown> {
  if (!corps) return {}
  if (typeof FormData !== "undefined" && corps instanceof FormData) {
    const objet: Record<string, unknown> = {}
    corps.forEach((valeur, cle) => {
      if (typeof valeur !== "string") {
        if (valeur.size === 0) return
        const url = navigateur() ? URL.createObjectURL(valeur) : ""
        // Les pièces jointes (PDF…) ne sont pas gardées en démo, seules les images s'affichent
        if (CHAMPS_FICHIER.has(cle)) objet[cle] = url
        return
      }
      let v: unknown = valeur
      if (valeur === "true") v = true
      else if (valeur === "false") v = false
      else if (valeur === "") v = null
      else if (CHAMPS_NOMBRE.has(cle) && /^-?\d+$/.test(valeur)) v = Number(valeur)
      if (cle.endsWith("[]") || cle === "facilities" || cle === "adhan_prieres") {
        const nom = cle.replace(/\[\]$/, "")
        objet[nom] = [...((objet[nom] as unknown[]) ?? []), v]
      } else objet[cle] = v
    })
    return objet
  }
  return { ...(corps as Record<string, unknown>) }
}

/** Utilisateur connecté d'après le faux jeton `demo.<id>` */
function connecte(): Compte | null {
  const jeton = jetons.acces()
  const id = jeton?.startsWith("demo.") ? Number(jeton.slice(5)) : NaN
  return lire().utilisateurs.find((u) => u.id === id && u.is_active) ?? null
}

function codesDe(u: Compte): string[] {
  const e = lire()
  if (u.is_admin) return CODES_PERMISSION.map((p) => p.code)
  const roles = e.attributions.filter((a) => a.user === u.id).map((a) => a.role)
  const ids = new Set(e.rolePermissions.filter((rp) => roles.includes(rp.role)).map((rp) => rp.permission))
  return e.permissions.filter((p) => ids.has(p.id)).map((p) => p.code)
}

function exiger(code?: string): Compte {
  const u = connecte()
  if (!u) throw erreur(401, "Connecte-toi pour continuer.")
  if (code && !codesDe(u).includes(code)) throw interdit()
  return u
}

const peut = (code: string) => {
  const u = connecte()
  return !!u && codesDe(u).includes(code)
}

/** Utilisateur sans son mot de passe, avec ses rôles à jour */
function public_(u: Compte): User {
  const e = lire()
  const { mot_de_passe: _mdp, ...reste } = u
  void _mdp
  return {
    ...reste,
    roles: e.attributions.filter((a) => a.user === u.id).map((a) => e.roles.find((r) => r.id === a.role)!).filter(Boolean),
  }
}

function journaliser(action: string, module: string, libelle: string | null, cible: number | null = null) {
  const e = lire()
  const u = connecte()
  e.journal.unshift({
    id: (e.journal[0]?.id ?? 0) + 1,
    acteur: u ? `${u.prenom} ${u.nom}` : "Visiteur",
    acteur_id: u?.id ?? null,
    action,
    module,
    cible_id: cible,
    libelle,
    created_at: new Date().toISOString(),
  })
}

const debut = (ev: Evenement) => ev.date_debut ?? `${ev.date}T00:00:00Z`
const passe = (ev: Evenement) => new Date(ev.date_fin ?? debut(ev)).getTime() < Date.now()

function enrichirEvenement(ev: Evenement): Evenement {
  const e = lire()
  const n = e.inscriptions.filter((i) => i.evenement === ev.id).length
  const places = ev.places ?? null
  return {
    ...ev,
    inscriptions_count: n,
    places_restantes: places === null ? null : Math.max(0, places - n),
    inscriptions_ouvertes:
      ev.statut === "publie" && ev.mode_inscription !== "libre" && !passe(ev) && (places === null || n < places),
  }
}

/* ------------------------------------------------------------------ collections CRUD */

type Cle = "evenements" | "actualites" | "archives" | "galerie" | "ressources" | "rappels" | "horaires" | "espaces" | "roles" | "permissions" | "signalements"

interface Collection {
  cle: Cle
  module: string
  /** visible sans être connecté */
  visible?: (x: Record<string, unknown>) => boolean
  libelle: (x: Record<string, unknown>) => string
  /** lecture réservée au bureau */
  privee?: boolean
  enrichir?: (x: never) => unknown
  defauts?: () => Record<string, unknown>
}

const COLLECTIONS: Record<string, Collection> = {
  "/api/evenements/": {
    cle: "evenements",
    module: "events",
    visible: (x) => x.statut === "publie" && x.visibilite !== "membres",
    libelle: (x) => String(x.titre),
    enrichir: enrichirEvenement as (x: never) => unknown,
    defauts: () => ({ statut: "publie", visibilite: "public", mode_inscription: "inscription", user: connecte()?.id }),
  },
  "/api/actualites/": {
    cle: "actualites",
    module: "news",
    visible: (x) => x.statut !== "brouillon" && !x.archived,
    libelle: (x) => String(x.titre),
    defauts: () => ({ statut: "publie", archived: false, duree: "jamais", user: connecte()?.id, user_display: connecte() ? `${connecte()!.prenom} ${connecte()!.nom}` : "" }),
  },
  "/api/archives/": { cle: "archives", module: "archives", privee: true, libelle: (x) => String(x.titre) },
  "/api/galerie/": {
    cle: "galerie",
    module: "galerie",
    visible: (x) => x.is_active !== false,
    libelle: (x) => String(x.titre),
    defauts: () => ({ is_active: true, a_la_une: false }),
  },
  "/api/ressourceislamique/": {
    cle: "ressources",
    module: "resources",
    visible: (x) => x.statut === "publie",
    libelle: (x) => String(x.titre),
    defauts: () => ({ statut: "publie", telechargements: 0, files: [], files_count: 0 }),
  },
  "/api/rappel-islamique/": { cle: "rappels", module: "reminders", visible: () => true, libelle: (x) => String(x.titre ?? x.source ?? "Rappel") },
  "/api/prayer-times/": {
    cle: "horaires",
    module: "prayer_times",
    visible: (x) => x.is_active !== false,
    libelle: (x) => `Grille du ${x.effective_date}`,
    defauts: () => ({ city: "Abidjan", country: "Côte d'Ivoire", timezone: "Africa/Abidjan", is_active: true }),
  },
  "/api/prayer-spaces/": {
    cle: "espaces",
    module: "prayer_spaces",
    visible: (x) => x.is_active !== false,
    libelle: (x) => String(x.name),
    defauts: () => ({ is_active: true, images: [], facilities: [], description: "" }),
  },
  "/api/roles/": { cle: "roles", module: "roles", privee: true, libelle: (x) => String(x.type) },
  "/api/permissions/": { cle: "permissions", module: "permissions", privee: true, libelle: (x) => String(x.code) },
  "/api/signalements-espaces/": { cle: "signalements", module: "prayer_spaces", privee: true, libelle: (x) => String(x.nom) },
}

function crud(col: Collection, methode: string, id: number | null, options: OptionsRequete): unknown {
  const e = lire()
  const liste = e[col.cle] as unknown as Record<string, unknown>[]
  const sortie = (x: Record<string, unknown>) => (col.enrichir ? col.enrichir(x as never) : x)
  const lecturePublique = options.auth === "non" || !peut(`${col.module}:read`)
  const codeLecture = col.cle === "signalements" ? "prayer_spaces:create" : `${col.module}:read`

  if (methode === "GET") {
    if (col.privee) exiger(codeLecture)
    if (id === null) {
      const visibles = lecturePublique && col.visible ? liste.filter(col.visible) : liste
      return visibles.map(sortie)
    }
    const x = liste.find((y) => y.id === id)
    if (!x || (lecturePublique && col.visible && !col.visible(x))) throw introuvable()
    return sortie(x)
  }

  if (methode === "POST" && id === null) {
    if (col.cle === "signalements") {
      const corps = lireCorps(options.corps)
      if (!corps.nom || !corps.lieu) throw erreur(400, "Indique le nom et l'emplacement.", { nom: corps.nom ? "" : "Ce champ est obligatoire." })
      const s = { id: nouvelId(), statut: "nouveau", created_at: new Date().toISOString(), ...corps }
      liste.unshift(s)
      sauver()
      return { id: s.id, detail: "Merci : le bureau va vérifier ce lieu." }
    }
    const u = exiger(`${col.module}:create`)
    const corps = lireCorps(options.corps)
    const x: Record<string, unknown> = { ...(col.defauts?.() ?? {}), ...corps, id: nouvelId(), created_at: new Date().toISOString() }
    if (col.cle === "roles" && liste.some((r) => String(r.type).toLowerCase() === String(x.type).toLowerCase()))
      throw erreur(400, "Ce rôle existe déjà.", { type: "Ce rôle existe déjà." })
    if (col.cle === "rappels" && x.date_prevue && liste.some((r) => r.date_prevue === x.date_prevue))
      throw erreur(400, "Un rappel est déjà prévu ce jour-là.", { date_prevue: "Un rappel est déjà prévu ce jour-là." })
    if (col.cle === "actualites" && x.statut !== "brouillon") x.notifiee_le = new Date().toISOString()
    if (col.cle === "evenements" && !x.date && typeof x.date_debut === "string") x.date = x.date_debut.slice(0, 10)
    if ("user" in x && x.user === undefined) x.user = u.id
    liste.unshift(x)
    journaliser("creer", col.module, col.libelle(x), x.id as number)
    sauver()
    return sortie(x)
  }

  if (id === null) throw introuvable()
  const index = liste.findIndex((y) => y.id === id)
  if (index < 0) throw introuvable()

  if (methode === "PATCH" || methode === "PUT") {
    exiger(col.cle === "signalements" ? "prayer_spaces:create" : `${col.module}:update`)
    if (col.cle === "roles" && liste[index].type === "admin") throw erreur(400, "Le rôle admin ne peut pas être modifié.")
    const corps = lireCorps(options.corps)
    if (col.cle === "rappels" && corps.date_prevue && liste.some((r) => r.id !== id && r.date_prevue === corps.date_prevue))
      throw erreur(400, "Un rappel est déjà prévu ce jour-là.", { date_prevue: "Un rappel est déjà prévu ce jour-là." })
    liste[index] = { ...liste[index], ...corps, updated_at: new Date().toISOString() }
    if (col.cle !== "signalements") journaliser("modifier", col.module, col.libelle(liste[index]), id)
    sauver()
    return sortie(liste[index])
  }

  if (methode === "DELETE") {
    exiger(col.cle === "signalements" ? "prayer_spaces:delete" : `${col.module}:delete`)
    if (col.cle === "roles" && liste[index].type === "admin") throw erreur(400, "Le rôle admin ne peut pas être supprimé.")
    const [retire] = liste.splice(index, 1)
    if (col.cle === "evenements") e.inscriptions = e.inscriptions.filter((i) => i.evenement !== id)
    if (col.cle === "roles") {
      e.attributions = e.attributions.filter((a) => a.role !== id)
      e.rolePermissions = e.rolePermissions.filter((rp) => rp.role !== id)
    }
    if (col.cle !== "signalements") journaliser("supprimer", col.module, col.libelle(retire), id)
    sauver()
    return undefined
  }
  throw introuvable()
}

/* ------------------------------------------------------------------ routes particulières */

function connexion(corps: Record<string, unknown>) {
  const e = lire()
  const matricule = String(corps.matricule ?? "").trim().toUpperCase()
  const u = e.utilisateurs.find((x) => x.matricule.toUpperCase() === matricule)
  if (!u || u.mot_de_passe !== corps.password) throw erreur(401, "Matricule ou mot de passe incorrect.")
  if (!u.is_active) throw erreur(403, "Ce compte est désactivé.")
  return {
    ...public_(u),
    password_change_required: u.password_changed === false,
    tokens: { access: `demo.${u.id}`, refresh: `demo.${u.id}` },
  }
}

const identifiants = (u: Compte) => ({ matricule: u.matricule, password: u.mot_de_passe })

function nouveauMatricule(): string {
  const e = lire()
  const aa = String(new Date().getFullYear()).slice(-2)
  const rangs = e.utilisateurs.map((u) => Number(u.matricule.slice(-4))).filter((n) => !Number.isNaN(n))
  return `AJM-IUA-${aa}-${String(Math.max(0, ...rangs) + 1).padStart(4, "0")}`
}

function creerCompte(donnees: object): Compte {
  const corps = donnees as Record<string, unknown>
  const e = lire()
  const u: Compte = {
    id: nouvelId(),
    matricule: (corps.matricule as string) || nouveauMatricule(),
    nom: String(corps.nom ?? "").toUpperCase(),
    prenom: String(corps.prenom ?? ""),
    telephone: String(corps.telephone ?? ""),
    filiere: (corps.filiere as string) ?? "",
    niveau: (corps.niveau as string) ?? null,
    genre: (corps.genre as string) ?? "",
    email: (corps.email as string) ?? null,
    photo: null,
    date_joined: new Date().toISOString(),
    is_member: true,
    is_admin: false,
    is_active: true,
    is_staff: false,
    password_changed: !e.parametres.changement_mot_de_passe,
    mot_de_passe: (corps.default_password as string) || e.parametres.mot_de_passe_initial,
    roles: [],
  }
  e.utilisateurs.push(u)
  const etudiant = e.roles.find((r) => r.type === "étudiant")
  if (etudiant) e.attributions.push({ id: nouvelId(), user: u.id, role: etudiant.id, date_attribution: u.date_joined })
  return u
}

function membres(methode: string, reste: string[], options: OptionsRequete): unknown {
  const e = lire()
  if (reste.length === 0) {
    if (methode === "GET") {
      exiger("members:read")
      const filtre = options.params?.is_member
      return e.utilisateurs.filter((u) => filtre === undefined || u.is_member === (filtre === true || filtre === "true")).map(public_)
    }
    if (methode === "POST") {
      exiger("members:create")
      const corps = lireCorps(options.corps)
      if (!corps.nom || !corps.prenom || !corps.telephone) throw erreur(400, "Nom, prénom et téléphone sont obligatoires.")
      const u = creerCompte(corps)
      journaliser("creer", "members", `${u.prenom} ${u.nom}`, u.id)
      sauver()
      return { user: public_(u), credentials: identifiants(u) }
    }
  }
  if (reste[0] === "import-excel") throw indisponible("L'import de fichier")
  const id = Number(reste[0])
  const u = e.utilisateurs.find((x) => x.id === id)
  if (!u) throw introuvable()
  if (reste[1] === "reset-password") {
    exiger("members:update")
    const corps = lireCorps(options.corps)
    u.mot_de_passe = (corps.default_password as string) || e.parametres.mot_de_passe_initial
    u.password_changed = false
    journaliser("reinitialiser", "members", `${u.prenom} ${u.nom}`, u.id)
    sauver()
    return { message: "Mot de passe réinitialisé.", credentials: identifiants(u) }
  }
  if (reste[1] === "photo") {
    exiger("members:update")
    u.photo = methode === "DELETE" ? null : ((lireCorps(options.corps).photo as string) ?? null)
    sauver()
    return public_(u)
  }
  if (methode === "GET") {
    exiger("members:read")
    return public_(u)
  }
  if (methode === "PATCH") {
    exiger("members:update")
    const { roles_ids, ...corps } = lireCorps(options.corps) as Record<string, unknown> & { roles_ids?: number[] }
    Object.assign(u, corps)
    if (Array.isArray(roles_ids)) {
      e.attributions = e.attributions.filter((a) => a.user !== u.id)
      for (const r of roles_ids) e.attributions.push({ id: nouvelId(), user: u.id, role: Number(r), date_attribution: new Date().toISOString() })
    }
    journaliser("modifier", "members", `${u.prenom} ${u.nom}`, u.id)
    sauver()
    return public_(u)
  }
  if (methode === "DELETE") {
    exiger("members:delete")
    if (u.id === connecte()?.id) throw erreur(400, "Tu ne peux pas supprimer ton propre compte.")
    if (u.matricule === COMPTES_DEMO.bureau.matricule || u.matricule === COMPTES_DEMO.membre.matricule)
      throw erreur(400, "Les comptes de démo ne peuvent pas être supprimés.")
    e.utilisateurs = e.utilisateurs.filter((x) => x.id !== id)
    e.attributions = e.attributions.filter((a) => a.user !== id)
    journaliser("supprimer", "members", `${u.prenom} ${u.nom}`, id)
    sauver()
    return undefined
  }
  throw introuvable()
}

function inscriptions(methode: string, reste: string[], options: OptionsRequete): unknown {
  const e = lire()
  const corps = lireCorps(options.corps)
  if (reste[0] === "mine") {
    const u = exiger()
    return e.inscriptions.filter((i) => i.user === u.id)
  }
  if (reste[0] === "pointer") {
    exiger("events:update")
    const code = String(corps.code ?? "").trim().toUpperCase()
    // Le QR de la carte de membre contient le matricule
    const membre = e.utilisateurs.find((u) => u.matricule.toUpperCase() === code)
    const ins = e.inscriptions.find(
      (i) => (i.code?.toUpperCase() === code || (membre && i.user === membre.id)) && (!corps.evenement || i.evenement === corps.evenement),
    )
    if (!ins) throw erreur(404, "Aucun billet ne correspond à ce code pour cet événement.")
    const deja = ins.presence === "present"
    ins.presence = "present"
    ins.pointe_le ??= new Date().toISOString()
    sauver()
    return { deja_pointe: deja, inscription: ins }
  }
  if (reste.length === 0 && methode === "GET") {
    exiger("events:read")
    const ev = options.params?.evenement
    return ev ? e.inscriptions.filter((i) => i.evenement === Number(ev)) : e.inscriptions
  }
  if (reste.length === 0 && methode === "POST") {
    const ev = e.evenements.find((x) => x.id === Number(corps.evenement))
    if (!ev) throw introuvable()
    const enrichi = enrichirEvenement(ev)
    if (ev.mode_inscription === "libre") throw erreur(400, "Entrée libre : pas besoin de s'inscrire à cet événement.")
    if (ev.ouverture_inscriptions && new Date(ev.ouverture_inscriptions).getTime() > Date.now())
      throw erreur(400, `Les inscriptions ouvrent le ${new Date(ev.ouverture_inscriptions).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}.`)
    if (!enrichi.inscriptions_ouvertes) throw erreur(400, "Les inscriptions sont fermées pour cet événement.")
    const u = connecte()
    if (u && e.inscriptions.some((i) => i.evenement === ev.id && i.user === u.id)) throw erreur(400, "Tu es déjà inscrit à cet événement.")
    if (!u && (!corps.nom_complet || !corps.email)) throw erreur(400, "Indique ton nom et ton e-mail.")
    const ins: InscriptionEvenement = {
      id: nouvelId(),
      evenement: ev.id,
      user: u?.id ?? null,
      user_display: u ? `${u.prenom} ${u.nom}` : undefined,
      user_matricule: u?.matricule,
      user_telephone: u?.telephone,
      nom_complet: u ? null : (corps.nom_complet as string),
      email: u ? null : (corps.email as string),
      telephone: (corps.telephone as string) ?? null,
      statut: "inscrit",
      code: Math.random().toString(36).slice(2, 12).toUpperCase(),
      presence: null,
      created_at: new Date().toISOString(),
    }
    e.inscriptions.push(ins)
    sauver()
    return ins
  }
  const id = Number(reste[0])
  const ins = e.inscriptions.find((i) => i.id === id)
  if (!ins) throw introuvable()
  if (reste[1] === "presence") {
    exiger("events:update")
    ins.presence = (corps.presence as InscriptionEvenement["presence"]) ?? null
    ins.pointe_le = ins.presence === "present" ? new Date().toISOString() : null
    sauver()
    return ins
  }
  if (methode === "DELETE") {
    const u = exiger()
    if (ins.user !== u.id && !codesDe(u).includes("events:delete")) throw interdit()
    e.inscriptions = e.inscriptions.filter((i) => i.id !== id)
    sauver()
    return undefined
  }
  throw introuvable()
}

function liens(cle: "attributions" | "rolePermissions", methode: string, id: number | null, options: OptionsRequete): unknown {
  const e = lire()
  const code = cle === "attributions" ? "roles" : "permissions"
  if (methode === "GET") {
    exiger(`${code}:read`)
    return e[cle]
  }
  if (methode === "POST") {
    const u = exiger(`${code}:update`)
    const corps = lireCorps(options.corps)
    if (cle === "attributions") {
      if (Number(corps.user) === u.id) throw erreur(400, "Tu ne peux pas changer tes propres rôles.")
      const lien = { id: nouvelId(), user: Number(corps.user), role: Number(corps.role), date_attribution: new Date().toISOString() }
      e.attributions.push(lien)
      sauver()
      return lien
    }
    const lien = { id: nouvelId(), role: Number(corps.role), permission: Number(corps.permission), created_at: new Date().toISOString() }
    e.rolePermissions.push(lien)
    sauver()
    return lien
  }
  if (methode === "PATCH" && cle === "attributions") {
    exiger("roles:update")
    const lien = e.attributions.find((a) => a.id === id)
    if (!lien) throw introuvable()
    Object.assign(lien, lireCorps(options.corps))
    sauver()
    return lien
  }
  if (methode === "DELETE") {
    exiger(`${code}:update`)
    ;(e[cle] as { id: number }[]).splice(
      (e[cle] as { id: number }[]).findIndex((x) => x.id === id),
      1,
    )
    sauver()
    return undefined
  }
  throw introuvable()
}

function adhesions(methode: string, reste: string[], options: OptionsRequete): unknown {
  const e = lire()
  if (reste.length === 0 && methode === "POST") {
    if (!e.parametres.adhesions_ouvertes) throw erreur(400, "Les demandes d'adhésion sont fermées pour le moment.")
    const corps = lireCorps(options.corps)
    if (!corps.consentement) throw erreur(400, "Merci d'accepter l'utilisation de tes informations.", { consentement: "Ce champ est obligatoire." })
    const d = {
      id: nouvelId(),
      nom: String(corps.nom ?? ""),
      prenom: String(corps.prenom ?? ""),
      telephone: String(corps.telephone ?? ""),
      email: (corps.email as string) ?? null,
      filiere: String(corps.filiere ?? ""),
      niveau: (corps.niveau as string) ?? null,
      genre: (corps.genre as "M" | "F") ?? "M",
      statut: "en_attente" as const,
      motif_refus: null,
      membre: null,
      matricule: null,
      traite_par: null,
      traite_le: null,
      created_at: new Date().toISOString(),
    }
    if (!e.parametres.validation_demandes) {
      const u = creerCompte(d)
      Object.assign(d, { statut: "validee", membre: u.id, matricule: u.matricule, traite_le: d.created_at })
      e.adhesions.unshift(d)
      sauver()
      return { statut: "validee", message: "Ton compte est créé.", credentials: identifiants(u) }
    }
    e.adhesions.unshift(d)
    sauver()
    return { statut: "en_attente", message: "Ta demande a bien été envoyée. Le bureau te contactera." }
  }
  if (reste.length === 0 && methode === "GET") {
    exiger("members:read")
    return e.adhesions
  }
  const acteur = exiger("members:create")
  const d = e.adhesions.find((x) => x.id === Number(reste[0]))
  if (!d) throw introuvable()
  if (d.statut !== "en_attente") throw erreur(400, "Cette demande a déjà été traitée.")
  const traite = { traite_par: `${acteur.prenom} ${acteur.nom}`, traite_le: new Date().toISOString() }
  if (reste[1] === "valider") {
    const u = creerCompte(d)
    Object.assign(d, traite, { statut: "validee", membre: u.id, matricule: u.matricule })
    journaliser("valider", "members", `${u.prenom} ${u.nom}`, u.id)
    sauver()
    return { demande: d, credentials: identifiants(u) }
  }
  if (reste[1] === "refuser") {
    Object.assign(d, traite, { statut: "refusee", motif_refus: (lireCorps(options.corps).motif as string) ?? null })
    journaliser("refuser", "members", `${d.prenom} ${d.nom}`, d.id)
    sauver()
    return d
  }
  throw introuvable()
}

/* ------------------------------------------------------------------ routeur */

export async function repondre<T>(chemin: string, options: OptionsRequete = {}): Promise<T> {
  // Petite attente pour que les écrans de chargement restent naturels
  await new Promise((r) => setTimeout(r, 120))
  return router(chemin, options) as T
}

function router(chemin: string, options: OptionsRequete): unknown {
  const e = lire()
  const methode = options.methode ?? "GET"
  const morceaux = chemin.split("?")[0].split("/").filter(Boolean)
  const corps = () => lireCorps(options.corps)

  // Compte
  if (chemin === "/login/" || chemin === "/auth/admin/login/") return connexion(corps())
  if (chemin === "/logout/" || chemin === "/token/refresh/") return {}
  if (chemin === "/register/") throw indisponible("L'inscription libre")
  if (chemin === "/user/") {
    const u = exiger()
    if (methode === "PATCH") {
      const c = corps()
      for (const champ of ["nom", "prenom", "telephone", "email"] as const) if (champ in c) (u[champ] as unknown) = c[champ]
      sauver()
    }
    return public_(u)
  }
  if (chemin === "/user/photo/") {
    const u = exiger()
    u.photo = methode === "DELETE" ? null : ((corps().photo as string) ?? null)
    sauver()
    return public_(u)
  }
  if (chemin === "/user/permissions/") return codesDe(exiger())
  if (chemin === "/change-password/") {
    const u = exiger()
    const c = corps()
    if (c.old_password !== u.mot_de_passe) throw erreur(400, "L'ancien mot de passe est incorrect.", { old_password: "Mot de passe incorrect." })
    if (String(c.new_password ?? "").length < 8) throw erreur(400, "8 caractères au moins.", { new_password: "8 caractères au moins." })
    u.mot_de_passe = String(c.new_password)
    u.password_changed = true
    sauver()
    return { message: "Mot de passe modifié." }
  }
  if (morceaux[0] === "push") throw indisponible("Les notifications")

  // Membres
  if (morceaux[0] === "auth" && morceaux[1] === "admin" && morceaux[2] === "users") return membres(methode, morceaux.slice(3), options)

  if (morceaux[0] !== "api") throw introuvable()
  const [, nom, ...reste] = morceaux

  switch (nom) {
    case "inscriptions-evenement":
      return inscriptions(methode, reste, options)
    case "userroles":
      return liens("attributions", methode, reste[0] ? Number(reste[0]) : null, options)
    case "role-permissions":
      return liens("rolePermissions", methode, reste[0] ? Number(reste[0]) : null, options)
    case "adhesions":
      return adhesions(methode, reste, options)
    case "parametres": {
      if (reste[0] === "publics") {
        const p = e.parametres
        return {
          nom_complet: p.nom_complet,
          sigle: p.sigle,
          email_contact: p.email_contact,
          telephone: p.telephone,
          adresse: p.adresse,
          facebook: p.facebook,
          whatsapp: p.whatsapp,
          adhesions_ouvertes: p.adhesions_ouvertes,
          nom_president: p.nom_president,
          annee_universitaire: p.annee_universitaire,
        }
      }
      if (reste[0] === "deconnecter-tous") {
        exiger("settings:update")
        return { message: "Toutes les sessions sont fermées (simulation en démo).", sessions: 3 }
      }
      if (methode === "PATCH") {
        exiger("settings:update")
        Object.assign(e.parametres, corps(), { updated_at: new Date().toISOString() })
        journaliser("modifier", "settings", "Paramètres")
        sauver()
        return e.parametres
      }
      exiger("settings:read")
      return e.parametres
    }
    case "journal": {
      exiger("journal:read")
      const filtre = options.params?.module
      const lignes = filtre ? e.journal.filter((l) => l.module === filtre) : e.journal
      const page = Number(options.params?.page ?? 1)
      const taille = 20
      return { total: lignes.length, page, pages: Math.max(1, Math.ceil(lignes.length / taille)), resultats: lignes.slice((page - 1) * taille, page * taille) }
    }
    case "dashboard-stats": {
      exiger()
      const recents = e.inscriptions.filter((i) => i.created_at && Date.now() - new Date(i.created_at).getTime() < 30 * 86_400_000)
      const actifs = e.utilisateurs.filter((u) => u.is_active && u.is_member).length
      return {
        members_active: actifs,
        events: e.evenements.length,
        resources: e.ressources.length,
        engagement_pct: actifs ? Math.round((new Set(recents.map((i) => i.user)).size / actifs) * 100) : 0,
      }
    }
    case "actualites":
      if (reste[1] === "notifier") {
        exiger("news:update")
        const a = e.actualites.find((x) => x.id === Number(reste[0]))
        if (!a) throw introuvable()
        if (a.statut === "brouillon" || a.archived) throw erreur(400, "Seule une actualité en ligne peut être annoncée aux membres.")
        a.notifiee_le = new Date().toISOString()
        sauver()
        return a
      }
      break
    case "ressourceislamique":
      if (reste[1] === "telechargement") {
        const r = e.ressources.find((x) => x.id === Number(reste[0]) && x.statut === "publie")
        if (!r) throw introuvable()
        r.telechargements = (r.telechargements ?? 0) + 1
        sauver()
        return { telechargements: r.telechargements }
      }
      break
    case "prayer-times":
      if (reste[0] === "current") {
        const actives = e.horaires
          .filter((h) => h.is_active && h.effective_date <= new Date().toISOString().slice(0, 10))
          .sort((a, b) => b.effective_date.localeCompare(a.effective_date))
        return actives[0] ?? {}
      }
      break
  }

  const col = COLLECTIONS[`/api/${nom}/`]
  if (!col) throw introuvable()
  return crud(col, methode, reste[0] ? Number(reste[0]) : null, options)
}
