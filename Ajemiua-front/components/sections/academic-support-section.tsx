import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BookOpen, Calculator, Globe, Briefcase, Clock } from "lucide-react"

const supportPrograms = [
  {
    icon: BookOpen,
    title: "Soutien en Littérature",
    description: "Aide aux dissertations, analyses de texte et méthodologie littéraire",
    subjects: ["Français", "Littérature", "Philosophie"],
    schedule: "Mardi et Jeudi 16h-18h",
    color: "bg-ajemiua-primary",
  },
  {
    icon: Calculator,
    title: "Mathématiques & Sciences",
    description: "Cours de rattrapage et exercices pratiques en sciences exactes",
    subjects: ["Mathématiques", "Physique", "Chimie"],
    schedule: "Lundi et Mercredi 17h-19h",
    color: "bg-ajemiua-secondary",
  },
  {
    icon: Globe,
    title: "Langues Étrangères",
    description: "Perfectionnement en langues avec des locuteurs natifs",
    subjects: ["Anglais", "Arabe", "Espagnol"],
    schedule: "Samedi 14h-17h",
    color: "bg-ajemiua-accent",
  },
  {
    icon: Briefcase,
    title: "Sciences Économiques",
    description: "Accompagnement en économie, gestion et comptabilité",
    subjects: ["Économie", "Gestion", "Comptabilité"],
    schedule: "Vendredi 15h-17h",
    color: "bg-ajemiua-primary",
  },
]

export function AcademicSupportSection() {
  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3 sm:mb-4">Programmes de Soutien Scolaire</h2>
          <p className="text-base sm:text-lg text-gray-600 max-w-3xl mx-auto">
            Nos programmes d'accompagnement académique sont conçus pour vous aider à exceller dans vos études.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-8 mb-10 sm:mb-12">
          {supportPrograms.map((program, index) => (
            <Card key={index} className="hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader>
                <div className="flex items-center space-x-4">
                  <div
                    className={`inline-flex items-center justify-center w-12 h-12 rounded-lg ${program.color} text-white`}
                  >
                    <program.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <CardTitle className="text-lg sm:text-xl text-ajemiua-primary">{program.title}</CardTitle>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <p className="text-sm sm:text-base text-gray-600 leading-relaxed">{program.description}</p>

                <div className="space-y-2">
                  <div className="flex items-start text-sm">
                    <BookOpen className="h-4 w-4 mr-2 text-ajemiua-primary" />
                    <span className="font-medium">Matières:</span>
                    <span className="ml-2 text-gray-600 break-words">{program.subjects.join(", ")}</span>
                  </div>

                  <div className="flex items-start text-sm">
                    <Clock className="h-4 w-4 mr-2 text-ajemiua-primary" />
                    <span className="font-medium">Horaires:</span>
                    <span className="ml-2 text-gray-600 break-words">{program.schedule}</span>
                  </div>
                </div>

                <Button className="w-full bg-ajemiua-primary hover:bg-ajemiua-accent">S'inscrire au programme</Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Section statistiques */}
        <div className="bg-ajemiua-muted rounded-2xl p-5 sm:p-8">
          <div className="text-center mb-6 sm:mb-8">
            <h3 className="text-xl sm:text-2xl font-bold text-ajemiua-primary mb-1.5 sm:mb-2">Nos Résultats</h3>
            <p className="text-ajemiua-muted-foreground">
              L'impact de nos programmes de soutien sur la réussite étudiante
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-8">
            <div className="text-center">
              <div className="text-3xl sm:text-4xl font-bold text-ajemiua-primary mb-1.5 sm:mb-2">95%</div>
              <div className="text-sm sm:text-base text-ajemiua-muted-foreground">Taux de réussite aux examens</div>
            </div>
            <div className="text-center">
              <div className="text-3xl sm:text-4xl font-bold text-ajemiua-primary mb-1.5 sm:mb-2">+2.5</div>
              <div className="text-sm sm:text-base text-ajemiua-muted-foreground">Points de moyenne gagnés</div>
            </div>
            <div className="text-center">
              <div className="text-3xl sm:text-4xl font-bold text-ajemiua-primary mb-1.5 sm:mb-2">150+</div>
              <div className="text-sm sm:text-base text-ajemiua-muted-foreground">Étudiants accompagnés</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
