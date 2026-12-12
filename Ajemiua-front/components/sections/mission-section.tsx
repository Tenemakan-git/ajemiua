import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Target, Eye, Compass } from "lucide-react"

export function MissionSection() {
  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3 sm:mb-4">Notre Mission</h2>
          <p className="text-base sm:text-lg text-gray-600 max-w-3xl mx-auto">
            L'AJEMIUA s'engage à promouvoir l'excellence académique et spirituelle au sein de la communauté étudiante
            musulmane de l'IUA.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8">
          <Card className="text-center hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 bg-ajemiua-primary text-ajemiua-primary-foreground rounded-full mx-auto mb-4">
                <Target className="h-6 w-6 sm:h-8 sm:w-8" />
              </div>
              <CardTitle className="text-lg sm:text-xl text-ajemiua-primary">Mission</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                Promouvoir l'entraide, l'apprentissage et les activités islamiques et estudiantines au sein de
                l'Institut Universitaire d'Abidjan, en créant un environnement propice à l'épanouissement spirituel et
                académique.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 bg-ajemiua-secondary text-ajemiua-secondary-foreground rounded-full mx-auto mb-4">
                <Eye className="h-6 w-6 sm:h-8 sm:w-8" />
              </div>
              <CardTitle className="text-lg sm:text-xl text-ajemiua-primary">Vision</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                Devenir la référence en matière d'association étudiante musulmane, formant des leaders conscients de
                leurs responsabilités spirituelles et sociales, capables de contribuer positivement à la société.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 bg-ajemiua-accent text-ajemiua-accent-foreground rounded-full mx-auto mb-4">
                <Compass className="h-6 w-6 sm:h-8 sm:w-8" />
              </div>
              <CardTitle className="text-lg sm:text-xl text-ajemiua-primary">Objectifs</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                Renforcer la fraternité islamique, faciliter l'intégration des nouveaux étudiants, organiser des
                activités éducatives et culturelles, et créer des opportunités d'entraide et de solidarité.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  )
}
