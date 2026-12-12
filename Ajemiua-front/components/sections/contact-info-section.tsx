import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MapPin, Phone, Mail, Clock, Users, MessageCircle } from "lucide-react"

const contactInfo = [
  {
    icon: MapPin,
    title: "Adresse",
    details: [
      "Institut Universitaire d'Abidjan",
      "Bureau: Mosquée Principale du Campus 2",
      "Abidjan, Côte d'Ivoire",
    ],
    color: "text-red-600",
  },
  {
    icon: Phone,
    title: "Téléphone",
    details: [
      "+225 07 08 54 92 86 (Principal)",
      "+225 07 59 94 68 73 (Secondaire)",
      "Disponible Lun-Ven 9h-17h",
      "Samedi 9h-12h",
    ],
    color: "text-blue-600",
  },
  {
    icon: Mail,
    title: "Email",
    details: ["Ajemiua@gmail.com"],
    color: "text-green-600",
  },
  {
    icon: MessageCircle,
    title: "WhatsApp",
    details: ["+225 XX XX XX XX", "Réponse rapide 24h/24", "Groupe AJEMIUA disponible", "Support multilingue"],
    color: "text-green-500",
  },
  {
    icon: Clock,
    title: "Horaires d'Ouverture",
    details: ["Lundi - Vendredi: 9h - 17h", "Samedi: 9h - 12h", "Dimanche: Fermé", "Permanences pendant Ramadan"],
    color: "text-purple-600",
  },
  {
    icon: Users,
    title: "Permanences",
    details: [
      "Bureau exécutif: Lun-Mer-Ven",
      "Responsable activités: Mar-Jeu",
      "Soutien scolaire: Sam matin",
      "Rendez-vous sur demande",
    ],
    color: "text-orange-600",
  },
]

export function ContactInfoSection() {
  return (
    <section className="py-12 sm:py-16 bg-ajemiua-muted">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-ajemiua-primary mb-3 sm:mb-4">Informations de Contact</h2>
          <p className="text-base sm:text-lg text-ajemiua-muted-foreground max-w-3xl mx-auto">
            Plusieurs moyens de nous joindre selon vos préférences et la nature de votre demande.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {contactInfo.map((info, index) => (
            <Card key={index} className="hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader>
                <CardTitle className="flex items-center space-x-3 text-ajemiua-primary">
                  <info.icon className={`h-6 w-6 ${info.color}`} />
                  <span>{info.title}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {info.details.map((detail, detailIndex) => (
                    <li key={detailIndex} className="text-sm sm:text-base text-ajemiua-muted-foreground leading-relaxed">
                      {detail}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-10 sm:mt-12 bg-white rounded-2xl p-5 sm:p-8">
          <div className="text-center mb-6">
            <h3 className="text-xl sm:text-2xl font-bold text-ajemiua-primary mb-2">Vous Souhaitez Nous Rendre Visite ?</h3>
            <p className="text-ajemiua-muted-foreground">
              Notre bureau est ouvert à tous les étudiants. N'hésitez pas à passer nous voir !
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6 text-center">
            <div className="space-y-2">
              <MapPin className="h-7 w-7 sm:h-8 sm:w-8 text-ajemiua-primary mx-auto" />
              <h4 className="font-semibold text-ajemiua-primary">Localisation</h4>
              <p className="text-sm text-ajemiua-muted-foreground">
                Campus Principal IUA
                <br />
                Bâtiment A, Salle 105
              </p>
            </div>

            <div className="space-y-2">
              <Clock className="h-7 w-7 sm:h-8 sm:w-8 text-ajemiua-primary mx-auto" />
              <h4 className="font-semibold text-ajemiua-primary">Meilleurs Créneaux</h4>
              <p className="text-sm text-ajemiua-muted-foreground">
                Mardi et Jeudi
                <br />
                14h - 16h
              </p>
            </div>

            <div className="space-y-2">
              <Users className="h-7 w-7 sm:h-8 sm:w-8 text-ajemiua-primary mx-auto" />
              <h4 className="font-semibold text-ajemiua-primary">Équipe Présente</h4>
              <p className="text-sm text-ajemiua-muted-foreground">
                Membres du bureau
                <br />
                et bénévoles
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
