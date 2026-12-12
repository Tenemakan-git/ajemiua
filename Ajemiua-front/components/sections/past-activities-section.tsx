import Image from "next/image"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Calendar, Users, Eye } from "lucide-react"

// Données d'exemple pour les activités passées
const pastActivities = [
  {
    id: "1",
    title: "Conférence sur la Gestion du Temps en Islam",
    date: new Date("2024-01-20"),
    category: "conference",
    participants: 120,
    images: ["/placeholder.svg?height=300&width=400"],
    summary: "Une conférence enrichissante sur l'importance de la gestion du temps selon les enseignements islamiques.",
  },
  {
    id: "2",
    title: "Formation en Leadership Islamique",
    date: new Date("2024-01-15"),
    category: "cours",
    participants: 45,
    images: ["/placeholder.svg?height=300&width=400"],
    summary: "Formation intensive sur les principes du leadership selon les valeurs islamiques.",
  },
  {
    id: "3",
    title: "Iftar Collectif - Ramadan 2023",
    date: new Date("2023-04-10"),
    category: "culturel",
    participants: 200,
    images: ["/placeholder.svg?height=300&width=400"],
    summary: "Moment de partage et de fraternité lors de notre iftar collectif annuel.",
  },
  {
    id: "4",
    title: "Collecte de Vêtements pour les Nécessiteux",
    date: new Date("2023-12-15"),
    category: "social",
    participants: 80,
    images: ["/placeholder.svg?height=300&width=400"],
    summary: "Campagne de solidarité qui a permis de collecter plus de 500 vêtements.",
  },
]

export function PastActivitiesSection() {
  const getCategoryColor = (category: string) => {
    switch (category) {
      case "conference":
        return "bg-ajemiua-primary text-ajemiua-primary-foreground"
      case "cours":
        return "bg-ajemiua-secondary text-ajemiua-secondary-foreground"
      case "social":
        return "bg-ajemiua-accent text-ajemiua-accent-foreground"
      case "culturel":
        return "bg-purple-500 text-white"
      default:
        return "bg-gray-500 text-white"
    }
  }

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case "conference":
        return "Conférence"
      case "cours":
        return "Formation"
      case "social":
        return "Action sociale"
      case "culturel":
        return "Culturel"
      default:
        return "Événement"
    }
  }

  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Nos Activités Récentes</h2>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto">
            Découvrez les moments forts de nos dernières activités et événements.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {pastActivities.map((activity) => (
            <Card key={activity.id} className="hover:shadow-lg transition-all duration-300 hover:-translate-y-1 pt-10 pb-10">
              {/* <div className="relative h-56">
                <Image
                  src={activity.images[0] || "/placeholder.svg"}
                  alt={activity.title}
                  fill
                  className="object-cover rounded-t-lg"
                />
                <div className="absolute top-4 left-4">
                  <Badge className={getCategoryColor(activity.category)}>{getCategoryLabel(activity.category)}</Badge>
                </div>
              </div> */}

              <CardHeader>
                <CardTitle className="text-lg text-ajemiua-primary">{activity.title}</CardTitle>
                <div className="flex items-center justify-between text-sm text-gray-500">
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 mr-1" />
                    {activity.date.toLocaleDateString("fr-FR")}
                  </div>
                  <div className="flex items-center">
                    <Users className="h-4 w-4 mr-1" />
                    {activity.participants} participants
                  </div>
                </div>
              </CardHeader>

              <CardContent>
                <p className="text-gray-600 leading-relaxed mb-4">{activity.summary}</p>
                <div className="flex items-center text-ajemiua-primary hover:text-ajemiua-accent cursor-pointer">
                  <Eye className="h-4 w-4 mr-2" />
                  <span className="text-sm font-medium">Voir plus de photos</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
