import { Card, CardContent } from "@/components/ui/card"
import { Calendar, Users, Award, Lightbulb, BookOpen } from "lucide-react"

const milestones = [
  {
    year: "2018",
    title: "Fondation de l'AJEMIUA",
    description: "Création de l'association par un groupe d'étudiants musulmans passionnés",
    icon: Lightbulb,
  },
  {
    year: "2019",
    title: "Premiers programmes",
    description: "Lancement des premiers cours de Tajwid et conférences islamiques",
    icon: BookOpen,
  },
  {
    year: "2020",
    title: "Expansion des activités",
    description: "Diversification avec des projets sociaux et d'entraide étudiante",
    icon: Users,
  },
  {
    year: "2021",
    title: "Reconnaissance officielle",
    description: "Obtention du statut officiel d'association étudiante de l'IUA",
    icon: Award,
  },
  {
    year: "2022-2024",
    title: "Croissance continue",
    description: "Expansion des membres et renforcement des partenariats",
    icon: Calendar,
  },
]

export function HistorySection() {
  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3 sm:mb-4">Notre Histoire</h2>
          <p className="text-base sm:text-lg text-gray-600 max-w-3xl mx-auto">
            Découvrez les moments clés qui ont marqué l'évolution de notre association depuis sa création.
          </p>
        </div>

        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-4 sm:left-1/2 transform sm:-translate-x-px h-full w-0.5 bg-ajemiua-primary/20"></div>

          <div className="space-y-8 sm:space-y-12">
            {milestones.map((milestone, index) => (
              <div
                key={index}
                className={`relative flex items-center ${index % 2 === 0 ? "sm:justify-start" : "sm:justify-end"}`}
              >
                {/* Timeline dot */}
                <div className="absolute left-4 sm:left-1/2 transform -translate-x-1/2 w-4 h-4 bg-ajemiua-primary rounded-full border-4 border-white shadow-lg z-10"></div>

                <Card
                  className={`w-full max-w-md hover:shadow-lg transition-shadow ml-0 sm:ml-auto pl-10 sm:pl-8 ${index % 2 === 0 ? "sm:mr-auto" : "sm:ml-auto"}`}
                >
                  <CardContent className="p-5 sm:p-6">
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0">
                        <div className="inline-flex items-center justify-center w-10 h-10 bg-ajemiua-primary text-ajemiua-primary-foreground rounded-full">
                          <milestone.icon className="h-5 w-5" />
                        </div>
                      </div>
                      <div className="flex-1">
                        <div className="text-sm font-medium text-ajemiua-primary mb-1">{milestone.year}</div>
                        <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">{milestone.title}</h3>
                        <p className="text-sm sm:text-base text-gray-600 leading-relaxed">{milestone.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
