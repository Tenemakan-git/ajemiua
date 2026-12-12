import Image from "next/image"
import { Card, CardContent } from "@/components/ui/card"
import { Users, Target } from "lucide-react"

export function AboutHeroSection() {
  return (
    <section className="py-10 sm:py-16 bg-gradient-to-br from-ajemiua-primary to-ajemiua-accent text-ajemiua-primary-foreground">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12 items-center">
          <div className="space-y-6 sm:space-y-8">
            <div className="space-y-4">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-balance">À propos de l'AJEMIUA</h1>
              <p className="text-base sm:text-xl opacity-90 text-pretty">
                Association des Jeunes Étudiants Musulmans de l'Institut Universitaire d'Abidjan
              </p>
            </div>

            <p className="text-sm sm:text-lg opacity-80 leading-relaxed text-pretty">
              Depuis notre création, nous nous efforçons de créer un environnement propice à l'épanouissement spirituel
              et académique de nos membres, tout en renforçant les liens fraternels au sein de notre communauté.
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center space-x-3">
                <Users className="h-6 w-6 sm:h-8 sm:w-8 text-ajemiua-secondary" />
                <div>
                  <div className="text-xl sm:text-2xl font-bold">3000+</div>
                  <div className="text-sm opacity-80">Membres</div>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <Target className="h-6 w-6 sm:h-8 sm:w-8 text-ajemiua-secondary" />
                <div>
                  <div className="text-xl sm:text-2xl font-bold">2018</div>
                  <div className="text-sm opacity-80">Fondation</div>
                </div>
              </div>
            </div>
          </div>

          <div className="relative">
            <Card className="overflow-hidden shadow-2xl">
              <CardContent className="p-0">
                <Image
                  src="images/AJEMIUA-logo.jpeg"
                  alt="Logo AJEMIUA"
                  width={600}
                  height={400}
                  className="w-full h-auto"
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  )
}
