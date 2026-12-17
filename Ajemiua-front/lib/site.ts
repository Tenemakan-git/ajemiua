// Contenu fixe du site public : liens, coordonnées, bureau, photos.

export const NAVIGATION = [
  { nom: "Accueil", href: "/" },
  { nom: "Événements", href: "/evenements" },
  { nom: "Galerie", href: "/galerie" },
  { nom: "Ressources", href: "/resources" },
  { nom: "Espaces de prière", href: "/prayer-spaces" },
  { nom: "À propos", href: "/about" },
  { nom: "Contact", href: "/contact" },
] as const

export const CONTACT = {
  email: "ajemiua@gmail.com",
  telephone: { affiche: "+225 07 08 54 92 86", lien: "tel:+2250708549286" },
  telephoneSecondaire: { affiche: "+225 07 59 94 68 73", lien: "tel:+2250759946873" },
  whatsapp: "https://chat.whatsapp.com/DFp24FFOSVVEPOKCoVSlb7",
  facebook: "https://www.facebook.com/ajemiua.jamat.5",
  tiktok: "https://www.tiktok.com/@ajemiua",
} as const

const photo = (id: string) => `/images/${id}.jpg`

export const LOGO = "/images/5c85a468cf56cea7a4fedb0287b3e2e0.png"

export const PHOTOS = {
  amphiAssemblee: photo("f5d30b93d4f0ba49136eaaf4c2faf5d4"),
  amphiConference: photo("bc24204be78d8a55259b37ec9ee21ad8"),
  amphiPlein: photo("06240448f9a7e1189c0b125c0bb7338d"),
  diplomees: photo("937749e793938c4d57cb7b7dcf6d19c2"),
  diplomeesScene: photo("0e2ec3521e3e990783e9297b31a9446e"),
  diplomeePortrait: photo("7037107bdde683296286bdaa8d868b57"),
  soeursGroupe: photo("a18c1a03fead7a18883b6a2741dd9500"),
  soeursSourires: photo("9651f6dc368f8f9c6a977ddc9499e16b"),
  soeursDuo: photo("b3293f5bf42b00a057c9ede828a10d4f"),
  freresDuo: photo("d9716054d4da52d8528b23f385e33ddf"),
  etudiantes: photo("b690a78c2af009271487a586bb5ce91d"),
  etudiant: photo("081561b3589d3c7d77eb49da0a75de5b"),
  repasFraternel: photo("3c886a15dfa20b3d36acf8c4fe1775d1"),
  repasSolidarite: photo("5866d7dfe71fb31c623a74f0b2682f35"),
  cours: photo("b925b72ac17a82ca77e5fa2bac620897"),
  intervenants: photo("132d37967b6559fa2974d3459412c2df"),
  afficheConference: photo("132b5a9e417331fff6f8e58b68b56f32"),
  afficheCulturelle: photo("2d671fabe4ffe63c08de8ede18f54d21"),
  president: photo("1390ab6d4bc6a4b293d95d5f07611d54"),
  membre1: photo("595b633b9afad667d15806bac8609f69"),
  membre2: photo("ce892955576e73f3d426183fd6820044"),
  membre3: photo("3711fbc461a17054eedc0c21ef0f76dc"),
} as const

export const MANDAT = "2025-2026"

export interface MembreBureau {
  nom: string
  poste: string
  detail: string
  photo?: string
}

// À COMPLÉTER : remplacer les noms et ajouter les photos (dans public/images/).
export const BUREAU: MembreBureau[] = [
  { nom: "Nom du président", poste: "Président", detail: `Mandat ${MANDAT}`, photo: PHOTOS.president },
  { nom: "Nom à compléter", poste: "Secrétaire général", detail: "Organisation et suivi" },
  { nom: "Nom à compléter", poste: "Trésorier", detail: "Finances et cotisations" },
  { nom: "Nom à compléter", poste: "Responsable des activités", detail: "Cours, conférences, sorties" },
  { nom: "Nom à compléter", poste: "Responsable des sœurs", detail: "Accueil et activités des sœurs" },
  { nom: "Nom à compléter", poste: "Responsable communication", detail: "Réseaux sociaux et site" },
]
