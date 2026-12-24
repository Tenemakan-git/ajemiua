/**
 * Données fictives du mode démo (NEXT_PUBLIC_DEMO=1). Noms d'exemple, aucune vraie personne.
 * Chargé seulement en mode démo (import dynamique dans client.ts).
 */
import type {
  Actualite,
  Archive,
  DemandeAdhesion,
  Evenement,
  GalerieMedia,
  InscriptionEvenement,
  LigneJournal,
  Permission,
  PrayerTimeConfig,
  RappelIslamique,
  RessourceIslamique,
  Role,
  RolePermission,
  User,
  UserRole,
} from "@/types"
import type { EspacePriere, SignalementEspace } from "../priere"
import type { Parametres } from "../parametres"
import { ACTUALITES_EXEMPLE, ESPACES_EXEMPLE, EVENEMENTS_EXEMPLE, GALERIE_EXEMPLE, RESSOURCES_EXEMPLE } from "@/lib/exemples"
import { PHOTOS } from "@/lib/site"

import { COMPTES_DEMO, MOT_DE_PASSE_DEMO } from "./comptes"
export { COMPTES_DEMO, MOT_DE_PASSE_DEMO }

export type Compte = User & { mot_de_passe: string }

export interface Etat {
  version: number
  prochainId: number
  utilisateurs: Compte[]
  evenements: Evenement[]
  inscriptions: InscriptionEvenement[]
  actualites: Actualite[]
  archives: Archive[]
  galerie: GalerieMedia[]
  ressources: RessourceIslamique[]
  rappels: RappelIslamique[]
  horaires: PrayerTimeConfig[]
  espaces: EspacePriere[]
  signalements: SignalementEspace[]
  roles: Role[]
  permissions: Permission[]
  rolePermissions: RolePermission[]
  attributions: UserRole[]
  adhesions: DemandeAdhesion[]
  journal: LigneJournal[]
  parametres: Parametres
}

export const VERSION_DEMO = 1

const maintenant = () => new Date().toISOString()
const ilYa = (jours: number) => new Date(Date.now() - jours * 86_400_000).toISOString()
const jour = (decalage: number) => new Date(Date.now() + decalage * 86_400_000).toISOString().slice(0, 10)

const MODULES = [
  "members",
  "roles",
  "permissions",
  "news",
  "events",
  "galerie",
  "resources",
  "reminders",
  "archives",
  "prayer_times",
  "prayer_spaces",
]
const LIBELLES: Record<string, string> = {
  members: "Membres",
  roles: "Rôles",
  permissions: "Permissions",
  news: "Actualités",
  events: "Événements",
  galerie: "Galerie",
  resources: "Bibliothèque",
  reminders: "Rappels",
  archives: "Archives",
  prayer_times: "Horaires de prière",
  prayer_spaces: "Espaces de prière",
}
const ACTIONS: Record<string, string> = { read: "Lire", create: "Créer", update: "Modifier", delete: "Supprimer" }

export const CODES_PERMISSION: { code: string; label: string }[] = [
  ...MODULES.flatMap((m) => Object.entries(ACTIONS).map(([a, v]) => ({ code: `${m}:${a}`, label: `${LIBELLES[m]} — ${v}` }))),
  { code: "push:send", label: "Notifications — Envoyer une notification de test" },
  { code: "settings:read", label: "Paramètres — Lire" },
  { code: "settings:update", label: "Paramètres — Modifier" },
  { code: "journal:read", label: "Journal d'activité — Lire" },
]

const FILIERES = ["Droit", "Informatique", "Gestion", "Communication", "Finance", "Sciences politiques"]
const NIVEAUX = ["Licence 1", "Licence 2", "Licence 3", "Master 1", "Master 2"]
const PRENOMS_F = ["Aminata", "Fatoumata", "Mariam", "Awa", "Kadiatou", "Aïcha", "Salimata", "Hawa", "Rokia", "Djeneba"]
const PRENOMS_M = ["Ibrahim", "Moussa", "Abdoulaye", "Souleymane", "Bakary", "Yacouba", "Seydou", "Lassina", "Issouf", "Drissa"]
const NOMS = ["Koné", "Traoré", "Coulibaly", "Ouattara", "Diallo", "Bamba", "Touré", "Cissé", "Sanogo", "Fofana", "Diaby", "Kouyaté"]

function membre(id: number, prenom: string, nom: string, genre: "M" | "F", annee: number, rang: number, jours: number): Compte {
  return {
    id,
    matricule: `AJM-IUA-${annee}-${String(rang).padStart(4, "0")}`,
    nom: nom.toUpperCase(),
    prenom,
    genre,
    filiere: FILIERES[id % FILIERES.length],
    niveau: NIVEAUX[id % NIVEAUX.length],
    telephone: `07 ${String(10 + ((id * 7) % 89)).padStart(2, "0")} ${String(10 + ((id * 13) % 89)).padStart(2, "0")} ${String(10 + ((id * 17) % 89)).padStart(2, "0")} ${String(10 + ((id * 23) % 89)).padStart(2, "0")}`,
    email: `${prenom.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")}.${nom.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")}@exemple.ci`,
    photo: null,
    date_joined: ilYa(jours),
    is_member: true,
    is_admin: false,
    is_active: true,
    is_staff: false,
    password_changed: true,
    roles: [],
    mot_de_passe: "Etudiant123",
  }
}

export function etatInitial(): Etat {
  const utilisateurs: Compte[] = [
    {
      ...membre(1, "Ibrahim", "Ouattara", "M", 24, 1, 420),
      matricule: COMPTES_DEMO.bureau.matricule,
      is_admin: true,
      is_staff: true,
      niveau: "Master 2",
      filiere: "Droit",
      mot_de_passe: MOT_DE_PASSE_DEMO,
      photo: null,
    },
    {
      ...membre(2, "Aminata", "Koné", "F", 25, 42, 80),
      matricule: COMPTES_DEMO.membre.matricule,
      niveau: "Licence 3",
      filiere: "Droit",
      mot_de_passe: MOT_DE_PASSE_DEMO,
    },
  ]
  let rang = 100
  for (let i = 0; i < 26; i++) {
    const f = i % 2 === 0
    const prenom = (f ? PRENOMS_F : PRENOMS_M)[i % 10]
    const nom = NOMS[(i * 5) % NOMS.length]
    const u = membre(3 + i, prenom, nom, f ? "F" : "M", i < 12 ? 24 : 25, rang++, 20 + i * 14)
    if (i === 25) u.is_member = false
    utilisateurs.push(u)
  }

  const roles: Role[] = [
    { id: 1, type: "admin", description: "Tous les droits sur le site." },
    { id: 2, type: "étudiant", description: "Membre de l'association." },
    { id: 3, type: "bureau", description: "Publie les contenus et gère les événements." },
    { id: 4, type: "trésorier", description: "Gère la trésorerie et les cotisations." },
  ]
  const permissions: Permission[] = CODES_PERMISSION.map((p, i) => ({ id: i + 1, ...p, created_at: ilYa(400) }))
  const idPerm = (code: string) => permissions.find((p) => p.code === code)!.id
  let lien = 1
  const rolePermissions: RolePermission[] = [
    ...permissions.map((p) => ({ id: lien++, role: 1, permission: p.id })),
    ...["news", "events", "galerie", "resources", "reminders"].flatMap((m) =>
      ["read", "create", "update"].map((a) => ({ id: lien++, role: 3, permission: idPerm(`${m}:${a}`) })),
    ),
    { id: lien++, role: 4, permission: idPerm("members:read") },
    { id: lien++, role: 4, permission: idPerm("archives:read") },
    { id: lien++, role: 4, permission: idPerm("archives:create") },
  ]
  let att = 1
  const attributions: UserRole[] = [
    { id: att++, user: 1, role: 1, date_attribution: ilYa(400) },
    ...utilisateurs.slice(1).map((u) => ({ id: att++, user: u.id, role: 2, date_attribution: u.date_joined })),
    { id: att++, user: 3, role: 3, date_attribution: ilYa(200) },
    { id: att++, user: 4, role: 3, date_attribution: ilYa(200) },
    { id: att++, user: 5, role: 4, date_attribution: ilYa(150) },
  ]
  for (const u of utilisateurs) u.roles = attributions.filter((a) => a.user === u.id).map((a) => roles.find((r) => r.id === a.role)!)

  const intervenants = ["Adama Sanogo", "Ousmane Cissé", null, "Imam Bakary Touré", null, null, null, null]
  const evenements: Evenement[] = EVENEMENTS_EXEMPLE.map((e, i) => ({
    ...e,
    id: Math.abs(e.id),
    inscriptions_count: undefined,
    statut: "publie",
    visibilite: "public",
    places: i === 1 ? 20 : i === 0 ? 150 : null,
    mode_inscription: i === 3 ? "libre" : "inscription",
    ouverture_inscriptions: i === 4 ? new Date(Date.now() + 5 * 86_400_000).toISOString() : null,
    intervenant: intervenants[i],
    lieu_adresse: e.lieu_nom === "Google Meet" ? null : "Institut Universitaire d'Abidjan",
    created_at: ilYa(40 - i),
    user: 1,
  }))
  evenements.push({
    id: 9,
    titre: "Atelier : préparer ses examens sereinement",
    description: "Méthodes de révision, gestion du stress et organisation du temps.",
    date: jour(25),
    date_debut: `${jour(25)}T15:00:00Z`,
    date_fin: `${jour(25)}T17:00:00Z`,
    media: PHOTOS.amphiConference,
    type: "Cours",
    statut: "brouillon",
    visibilite: "public",
    mode_inscription: "inscription",
    lieu_nom: "Salle 12, Campus 1",
    created_at: ilYa(1),
    user: 1,
  })

  // Inscrits : des membres et quelques invités
  const inscriptions: InscriptionEvenement[] = []
  let idIns = 1
  const nbInscrits = [24, 18, 30, 0, 0, 40, 35, 28]
  evenements.slice(0, 8).forEach((e, i) => {
    for (let k = 0; k < nbInscrits[i]; k++) {
      const u = utilisateurs[(k + i) % utilisateurs.length]
      const invite = k % 6 === 5
      const passe = i >= 5
      inscriptions.push({
        id: idIns++,
        evenement: e.id,
        user: invite ? null : u.id,
        user_display: invite ? undefined : `${u.prenom} ${u.nom}`,
        user_matricule: invite ? undefined : u.matricule,
        user_telephone: invite ? undefined : u.telephone,
        nom_complet: invite ? `Invité ${k + 1}` : null,
        email: invite ? `invite${k + 1}@exemple.ci` : null,
        statut: "inscrit",
        code: `DEMO${String(e.id).padStart(2, "0")}${String(k).padStart(4, "0")}`,
        presence: passe ? (k % 5 === 4 ? "absent" : "present") : null,
        pointe_le: passe && k % 5 !== 4 ? e.date_debut ?? null : null,
        created_at: ilYa(10 + k),
      })
    }
  })
  // Le membre de démo est inscrit à deux événements à venir
  for (const e of [evenements[0], evenements[2]]) {
    if (!inscriptions.some((x) => x.evenement === e.id && x.user === 2))
      inscriptions.push({
        id: idIns++,
        evenement: e.id,
        user: 2,
        user_display: "Aminata KONÉ",
        user_matricule: COMPTES_DEMO.membre.matricule,
        statut: "inscrit",
        code: `DEMOMB${e.id}`,
        presence: null,
        created_at: ilYa(3),
      })
  }

  const actualites: Actualite[] = [
    ...ACTUALITES_EXEMPLE.map((a, i) => ({
      ...a,
      id: Math.abs(a.id),
      duree: "jamais",
      statut: "publie" as const,
      archived: false,
      notifiee_le: i === 0 ? ilYa(5) : null,
      created_at: ilYa(5 + i * 4),
      user_display: "Ibrahim OUATTARA",
      user: 1,
    })),
    {
      id: 4,
      titre: "Collecte de vêtements pour la rentrée",
      contenu: "Déposez vos dons au bureau de l'association, Campus 2, jusqu'à la fin du mois.",
      media: PHOTOS.repasFraternel,
      date: jour(0),
      type: "Solidarité",
      duree: "1 mois",
      statut: "brouillon",
      archived: false,
      created_at: ilYa(0),
      user_display: "Ibrahim OUATTARA",
      user: 1,
    },
    {
      id: 5,
      titre: "Résultats de l'assemblée générale",
      contenu: "Le nouveau bureau a été élu pour l'année universitaire.",
      media: PHOTOS.amphiAssemblee,
      date: jour(-120),
      type: "Vie associative",
      duree: "jamais",
      statut: "publie",
      archived: true,
      created_at: ilYa(120),
      user_display: "Ibrahim OUATTARA",
      user: 1,
    },
  ]

  const archives: Archive[] = [
    { id: 1, titre: "Compte rendu de l'assemblée générale", type: "Compte rendu", contenu: "Ordre du jour, votes et décisions de l'assemblée générale.", created_at: ilYa(120), user: 1 },
    { id: 2, titre: "Bilan de la journée de solidarité", type: "Bilan", contenu: "120 repas servis, 35 bénévoles mobilisés.", created_at: ilYa(9), user: 1 },
    { id: 3, titre: "Rapport financier du semestre", type: "Rapport", contenu: "Cotisations, dons et dépenses du semestre.", created_at: ilYa(60), user: 1 },
  ]

  const galerie: GalerieMedia[] = GALERIE_EXEMPLE.map((m, i) => ({
    ...m,
    id: Math.abs(m.id),
    is_active: true,
    date_prise: m.created_at?.slice(0, 10) ?? null,
    a_la_une: i === 0,
    user: 1,
  }))

  const ressources: RessourceIslamique[] = RESSOURCES_EXEMPLE.map((r, i) => ({
    ...r,
    id: Math.abs(r.id),
    description: "Support de cours de la bibliothèque de l'association.",
    telechargements: [128, 96, 210, 74, 55, 31, 40, 182, 67][i] ?? 10,
    is_featured: i === 2,
    created_at: ilYa(30 + i * 10),
    files_count: 1,
    files: [],
  }))

  const rappels: RappelIslamique[] = [
    { id: 1, titre: "La patience", contenu_arabe: "وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ", traduction: "Cherchez secours dans l'endurance et la prière.", type: "Verset Coranique", source: "Sourate Al-Baqara (2), verset 45", date_prevue: jour(0), heure_notification: "06:30" },
    { id: 2, titre: "Le bon comportement", contenu_arabe: "إِنَّ مِنْ أَخْيَرِكُمْ أَحْسَنَكُمْ خُلُقًا", traduction: "Les meilleurs d'entre vous sont ceux qui ont le meilleur comportement.", type: "Hadith", source: "Sahih al-Bukhari", rapporter_par: "Abdullah ibn Amr", date_prevue: jour(1), heure_notification: "06:30" },
    { id: 3, titre: "Avant les examens", contenu_arabe: "رَبِّ زِدْنِي عِلْمًا", traduction: "Seigneur, accrois mes connaissances.", type: "Doua", source: "Sourate Ta-Ha (20), verset 114", date_prevue: jour(2), heure_notification: null },
    { id: 4, contenu_arabe: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا", traduction: "À côté de la difficulté est, certes, une facilité.", type: "Verset Coranique", source: "Sourate Ash-Sharh (94), verset 5" },
    { id: 5, contenu_arabe: "الْكَلِمَةُ الطَّيِّبَةُ صَدَقَةٌ", traduction: "La bonne parole est une aumône.", type: "Hadith", source: "Sahih Muslim", rapporter_par: "Abu Hurayra" },
  ].map((r) => ({ ...r, user: 1, created_at: ilYa(10) }))

  const horaires: PrayerTimeConfig[] = [
    {
      id: 1,
      city: "Abidjan",
      country: "Côte d'Ivoire",
      timezone: "Africa/Abidjan",
      effective_date: jour(-20),
      fajr: "05:03",
      dhuhr: "12:09",
      asr: "15:31",
      maghrib: "18:05",
      isha: "19:14",
      dhuhr_iqama: "12:30",
      jumua: "13:15",
      adhan_prieres: ["fajr", "maghrib"],
      methode_calcul: "mwl",
      is_active: true,
      created_at: ilYa(20),
    },
  ]

  const espaces: EspacePriere[] = ESPACES_EXEMPLE.map((e) => ({ ...e, id: Math.abs(Number(e.id)), is_active: true }))

  const signalements: SignalementEspace[] = [
    { id: 1, nom: "Salle du bâtiment C", campus: "Campus 1", lieu: "Rez-de-chaussée, à côté de l'amphi", contact: "07 00 00 00 00", details: "Tapis disponibles, ablutions à l'étage.", statut: "nouveau", created_at: ilYa(1) },
  ]

  const adhesions: DemandeAdhesion[] = [
    { id: 1, nom: "Diaby", prenom: "Mariam", telephone: "07 44 55 66 77", email: "mariam.diaby@exemple.ci", filiere: "Gestion", niveau: "Licence 1", genre: "F", statut: "en_attente", motif_refus: null, membre: null, matricule: null, traite_par: null, traite_le: null, created_at: ilYa(1) },
    { id: 2, nom: "Fofana", prenom: "Seydou", telephone: "05 11 22 33 44", email: null, filiere: "Informatique", niveau: "Licence 2", genre: "M", statut: "en_attente", motif_refus: null, membre: null, matricule: null, traite_par: null, traite_le: null, created_at: ilYa(2) },
    { id: 3, nom: "Kouyaté", prenom: "Hawa", telephone: "01 22 33 44 55", email: "hawa.k@exemple.ci", filiere: "Droit", niveau: "Master 1", genre: "F", statut: "validee", motif_refus: null, membre: 10, matricule: utilisateurs[9].matricule, traite_par: "Ibrahim OUATTARA", traite_le: ilYa(6), created_at: ilYa(7) },
  ]

  const journal: LigneJournal[] = [
    { action: "creer", module: "news", libelle: "Ouverture des inscriptions aux cours de langue arabe", jours: 5 },
    { action: "modifier", module: "events", libelle: "Leadership et intelligence émotionnelle", jours: 4 },
    { action: "valider", module: "members", libelle: "Hawa KOUYATÉ", jours: 6 },
    { action: "creer", module: "galerie", libelle: "Remise des diplômes", jours: 2 },
    { action: "modifier", module: "settings", libelle: "Paramètres", jours: 1 },
    { action: "creer", module: "reminders", libelle: "La patience", jours: 1 },
  ].map((l, i) => ({
    id: 6 - i,
    acteur: "Ibrahim OUATTARA",
    acteur_id: 1,
    action: l.action,
    module: l.module,
    cible_id: null,
    libelle: l.libelle,
    created_at: ilYa(l.jours),
  }))
  journal.sort((a, b) => b.id - a.id)

  const parametres: Parametres = {
    nom_complet: "Association des Jeunes Étudiants Musulmans de l'IUA",
    sigle: "AJEMIUA",
    email_contact: "contact@exemple.ci",
    telephone: "+225 07 00 00 00 00",
    adresse: "Institut Universitaire d'Abidjan",
    facebook: null,
    whatsapp: null,
    adhesions_ouvertes: true,
    nom_president: "I. Ouattara",
    annee_universitaire: "2026-2027",
    validation_demandes: true,
    changement_mot_de_passe: true,
    mot_de_passe_initial: "Etudiant123",
    notif_evenement: true,
    notif_actualite: true,
    rappel_avant_evenement: true,
    rappel_du_jour: true,
    heure_rappel_du_jour: "06:00",
    rentree: jour(-90),
    fin_annee: jour(200),
    duree_session_jours: 30,
    tentatives_max: 5,
    duree_blocage_minutes: 15,
    alerte_connexion: false,
    updated_at: maintenant(),
  }

  return {
    version: VERSION_DEMO,
    prochainId: 1000,
    utilisateurs,
    evenements,
    inscriptions,
    actualites,
    archives,
    galerie,
    ressources,
    rappels,
    horaires,
    espaces,
    signalements,
    roles,
    permissions,
    rolePermissions,
    attributions,
    adhesions,
    journal,
    parametres,
  }
}
