// Textes d'exemple de la maquette, affichés en développement quand l'API ne renvoie rien.
// Jamais en production (sauf NEXT_PUBLIC_EXEMPLES=1) : de faux événements ou de faux horaires
// de prière tromperaient les visiteurs.
import type { Actualite, Evenement, GalerieMedia, PrayerSpace, RessourceIslamique } from "@/types"
import type { Horaires } from "@/lib/prayer/horaires"
import { PHOTOS } from "@/lib/site"

export const EXEMPLES_ACTIFS =
  process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_EXEMPLES === "1"

export const HORAIRES_EXEMPLE: Horaires = {
  fajr: "05:03",
  dhuhr: "12:09",
  asr: "15:31",
  maghrib: "18:05",
  isha: "19:14",
  ville: "Abidjan",
}

const dansJours = (jours: number, hhmm: string) => {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() + jours)
  return `${d.toISOString().slice(0, 10)}T${hhmm}:00Z`
}

const evenement = (
  id: number,
  titre: string,
  type: string,
  jours: number,
  debut: string,
  fin: string,
  lieu: string,
  media: string,
  inscrits: number,
  description: string,
): Evenement => ({
  id: -id,
  titre,
  type,
  description,
  media,
  date: dansJours(jours, debut).slice(0, 10),
  date_debut: dansJours(jours, debut),
  date_fin: dansJours(jours, fin),
  lieu_nom: lieu,
  inscriptions_count: inscrits,
})

export const EVENEMENTS_EXEMPLE: Evenement[] = [
  evenement(1, "Leadership et intelligence émotionnelle", "Conférence", 12, "20:30", "22:00", "Google Meet", PHOTOS.afficheConference, 42, "Maîtriser ses émotions pour mieux guider les autres. Une soirée avec Adama Sanogo, ouverte à tous les étudiants."),
  evenement(2, "Cours de tajwid, session du samedi", "Cours", 16, "09:00", "11:00", "Salle de prière, Campus 2", PHOTOS.cours, 18, "Les règles de récitation, leçon par leçon, pour tous les niveaux."),
  evenement(3, "Soirée de bilan et de fraternité", "Social", 20, "18:30", "21:00", "Amphithéâtre A, Campus 1", PHOTOS.amphiPlein, 64, "Une soirée pour faire le point sur l'année et préparer la suite, ensemble."),
  evenement(4, "Soirée de récitation du Coran", "Spirituel", 38, "18:30", "21:00", "Amphithéâtre, Campus 2", PHOTOS.intervenants, 31, "Récitations et rappels, en présence de nos invités."),
  evenement(5, "Journée d'accueil des nouveaux étudiants", "Social", 45, "10:00", "16:00", "Campus IUA", PHOTOS.etudiant, 120, "Visite du campus, rencontre avec le bureau et repas partagé."),
  evenement(6, "Remise des diplômes", "Culturel", -15, "09:00", "13:00", "Campus IUA", PHOTOS.diplomeesScene, 210, "Félicitations à nos nouveaux diplômés."),
  evenement(7, "Journée de solidarité", "Social", -9, "08:00", "17:00", "Campus 2", PHOTOS.repasSolidarite, 85, "Merci à tous les bénévoles qui ont rendu cette journée possible."),
  evenement(8, "Journée d'intégration des sœurs", "Social", -32, "09:00", "16:00", "Campus IUA", PHOTOS.soeursGroupe, 76, "Une journée d'échange et de partage entre sœurs."),
]

const actualite = (
  id: number,
  titre: string,
  type: string,
  jours: number,
  media: string,
  contenu: string,
): Actualite => ({ id: -id, titre, type, media, contenu, date: dansJours(jours, "08:00").slice(0, 10), user: 0 })

export const ACTUALITES_EXEMPLE: Actualite[] = [
  actualite(1, "Ouverture des inscriptions aux cours de langue arabe", "Annonce", -5, PHOTOS.etudiant, "Les cours reprennent en janvier, deux soirs par semaine, pour les niveaux débutant et intermédiaire."),
  actualite(2, "Retour en images sur la journée de solidarité", "Solidarité", -9, PHOTOS.repasSolidarite, "Merci à tous les bénévoles qui ont rendu cette journée possible."),
  actualite(3, "Félicitations à nos nouveaux diplômés", "Cérémonie", -15, PHOTOS.diplomeesScene, "Retour sur la cérémonie de remise des diplômes de l'IUA."),
]

const ressource = (
  id: number,
  titre: string,
  categorie: NonNullable<RessourceIslamique["categorie"]>,
  auteur: string,
): RessourceIslamique => ({ id: -id, titre, categorie, auteur_nom: auteur, type: "pdf", statut: "publie" })

export const RESSOURCES_EXEMPLE: RessourceIslamique[] = [
  ressource(1, "Riyad as-Salihin", "hadith", "An-Nawawi"),
  ressource(2, "Les 40 hadiths", "hadith", "An-Nawawi"),
  ressource(3, "Le Tajwid simplifié", "tajwid", "Support AJEMIUA"),
  ressource(4, "La prière du Prophète ﷺ", "fiqh", "Al-Albani"),
  ressource(5, "Les piliers de l'Islam", "aqida", "Support AJEMIUA"),
  ressource(6, "Al-Aqida al-Wasitiyya", "aqida", "Ibn Taymiyya"),
  ressource(7, "Bulugh al-Maram", "fiqh", "Ibn Hajar"),
  ressource(8, "Juz' Amma, avec traduction", "coran", "Support AJEMIUA"),
  ressource(9, "Concilier études et pratique religieuse", "general", "Support AJEMIUA"),
]

const media = (id: number, titre: string, jours: number, image: string, categorie?: string, album?: string): GalerieMedia => ({
  id: -id,
  titre,
  type: "photo",
  image,
  categorie,
  album,
  created_at: dansJours(jours, "12:00"),
})

export const GALERIE_EXEMPLE: GalerieMedia[] = [
  media(1, "Groupe de sœurs de l'AJEMIUA", -2, PHOTOS.soeursGroupe, "Remises de diplômes", "Remise des diplômes"),
  media(2, "Trois diplômées en toge", -2, PHOTOS.diplomees, "Remises de diplômes", "Remise des diplômes"),
  media(3, "Diplômées sur scène", -2, PHOTOS.diplomeesScene, "Remises de diplômes", "Remise des diplômes"),
  media(4, "Une diplômée de l'IUA", -3, PHOTOS.diplomeePortrait, "Remises de diplômes", "Remise des diplômes"),
  media(5, "Conférence de rentrée", -33, PHOTOS.amphiConference, "Conférences", "Conférence de rentrée"),
  media(6, "Deux frères à la remise des diplômes", -33, PHOTOS.freresDuo, "Vie des frères", "Remise des diplômes"),
  media(7, "Repas de la journée de solidarité", -35, PHOTOS.repasSolidarite, "Solidarité", "Journée de solidarité"),
  media(8, "Sourires après la cérémonie", -36, PHOTOS.soeursSourires, "Vie des sœurs", "Remise des diplômes"),
  media(9, "Soirée des intervenants", -62, PHOTOS.intervenants, "Conférences", "Conférence de rentrée"),
  media(10, "Étudiantes de l'AJEMIUA", -63, PHOTOS.etudiantes, "Vie des sœurs"),
  media(11, "Repas fraternel", -64, PHOTOS.repasFraternel, "Solidarité", "Journée de solidarité"),
  media(12, "Amphithéâtre plein", -65, PHOTOS.amphiPlein, "Conférences", "Conférence de rentrée"),
  media(13, "Deux membres de l'AJEMIUA", -92, PHOTOS.soeursDuo, "Vie des sœurs"),
  media(14, "Cours du samedi", -93, PHOTOS.cours, "Culturel"),
  media(15, "Soirée de récitation", -94, PHOTOS.etudiant, "Culturel", "Journée culturelle"),
  media(16, "Assemblée générale", -95, PHOTOS.amphiAssemblee, "Conférences"),
]

const espace = (
  id: number,
  name: string,
  campus: string,
  location: string,
  capacity: number,
  facilities: string[],
  images: string[] = [],
): PrayerSpace => ({ id: -id, name, campus, location, description: "", capacity, facilities, images })

export const ESPACES_EXEMPLE: PrayerSpace[] = [
  espace(1, "Mosquée principale du Campus 2", "Campus 2", "Bureau de l'AJEMIUA sur place", 300, ["Ablutions", "Accès 24h/24", "Espace sœurs", "Corans disponibles"], [PHOTOS.etudiantes]),
  espace(2, "Salle de prière du Campus 1", "Campus 1", "Bâtiment principal, rez-de-chaussée", 80, ["Ablutions", "Tapis fournis"]),
  espace(3, "Salle de prière du Campus 3", "Campus 3", "À côté de la bibliothèque", 60, ["Ablutions", "Espace sœurs"]),
]
