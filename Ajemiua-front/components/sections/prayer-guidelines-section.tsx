import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle, AlertCircle, Info, Heart } from "lucide-react"

const guidelines = [
  {
    category: "Règles de Conduite",
    icon: CheckCircle,
    color: "text-green-600",
    items: [
      "Maintenir le silence et la sérénité dans les espaces de prière",
      "Retirer ses chaussures avant d'entrer dans la mosquée",
      "Porter une tenue vestimentaire appropriée et modeste",
      "Respecter les horaires de prière collective",
      "Éteindre ou mettre en mode silencieux les téléphones portables",
    ],
  },
  {
    category: "Préparation à la Prière",
    icon: Info,
    color: "text-blue-600",
    items: [
      "Effectuer les ablutions dans les espaces dédiés",
      "Vérifier la direction de la Qibla (indiquée dans chaque espace)",
      "Utiliser les tapis de prière mis à disposition",
      "Arriver quelques minutes avant l'heure de prière",
      "Réciter les invocations d'entrée dans la mosquée",
    ],
  },
  {
    category: "Respect et Fraternité",
    icon: Heart,
    color: "text-red-600",
    items: [
      "Saluer vos frères et sœurs avec le salut islamique",
      "Laisser de l'espace pour les autres fidèles",
      "Aider les nouveaux étudiants à s'orienter",
      "Participer aux prières collectives quand possible",
      "Contribuer à la propreté et à l'entretien des lieux",
    ],
  },
  {
    category: "Informations Pratiques",
    icon: AlertCircle,
    color: "text-orange-600",
    items: [
      "Les espaces sont ouverts 24h/24 sauf indication contraire",
      "Des Corans et livres de prière sont disponibles",
      "En cas de problème, contacter l'AJEMIUA",
      "Respecter les consignes spécifiques à chaque campus",
      "Signaler tout dysfonctionnement ou besoin d'entretien",
    ],
  },
]

export function PrayerGuidelinesSection() {
  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3 sm:mb-4">Guide d'Utilisation</h2>
          <p className="text-base sm:text-lg text-gray-600 max-w-3xl mx-auto">
            Respectons ensemble les règles et l'étiquette islamique pour maintenir la sérénité de nos espaces de prière.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-8">
          {guidelines.map((guideline, index) => (
            <Card key={index} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center space-x-3 text-ajemiua-primary">
                  <guideline.icon className={`h-6 w-6 ${guideline.color}`} />
                  <span>{guideline.category}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {guideline.items.map((item, itemIndex) => (
                    <li key={itemIndex} className="flex items-start space-x-3">
                      <div
                        className={`w-2 h-2 rounded-full ${guideline.color.replace("text-", "bg-")} mt-2 flex-shrink-0`}
                      ></div>
                      <span className="text-sm sm:text-base text-gray-700 leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-10 sm:mt-12 bg-ajemiua-muted rounded-2xl p-5 sm:p-8 text-center">
          <h3 className="text-xl sm:text-2xl font-bold text-ajemiua-primary mb-3 sm:mb-4">Besoin d'Aide ou d'Information ?</h3>
          <p className="text-ajemiua-muted-foreground mb-6 max-w-2xl mx-auto">
            Notre équipe est là pour vous accompagner et répondre à toutes vos questions concernant les espaces de
            prière et les pratiques religieuses sur le campus.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <div className="text-center">
              <div className="font-semibold text-ajemiua-primary">Contact AJEMIUA</div>
              <div className="text-ajemiua-muted-foreground">ajemiua@gmail.com</div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-ajemiua-primary">WhatsApp</div>
              <div className="text-ajemiua-muted-foreground">+225 07 08 54 92 86</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
