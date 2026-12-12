import { MapPin, Clock, Users, Star } from "lucide-react"

export function PrayerSpacesHeroSection() {
  return (
    <section className="py-10 sm:py-16 bg-gradient-to-br from-ajemiua-primary to-ajemiua-accent text-ajemiua-primary-foreground">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-7 sm:space-y-8">
          <div className="space-y-3 sm:space-y-4">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-balance">Espaces de Prière</h1>
            <p className="text-base sm:text-xl opacity-90 text-pretty max-w-3xl mx-auto">
              Trouvez les mosquées et espaces de prière sur tous les campus de l'IUA
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 max-w-4xl mx-auto">
            <div className="flex flex-col items-center space-y-1.5 sm:space-y-2">
              <MapPin className="h-7 w-7 sm:h-8 sm:w-8 text-ajemiua-secondary" />
              <div className="text-xl sm:text-2xl font-bold">5</div>
              <div className="text-sm opacity-80">Campus couverts</div>
            </div>
            <div className="flex flex-col items-center space-y-1.5 sm:space-y-2">
              <Clock className="h-7 w-7 sm:h-8 sm:w-8 text-ajemiua-secondary" />
              <div className="text-xl sm:text-2xl font-bold">24/7</div>
              <div className="text-sm opacity-80">Accès libre</div>
            </div>
            <div className="flex flex-col items-center space-y-1.5 sm:space-y-2">
              <Users className="h-7 w-7 sm:h-8 sm:w-8 text-ajemiua-secondary" />
              <div className="text-xl sm:text-2xl font-bold">300+</div>
              <div className="text-sm opacity-80">Capacité totale</div>
            </div>
            <div className="flex flex-col items-center space-y-1.5 sm:space-y-2">
              <Star className="h-7 w-7 sm:h-8 sm:w-8 text-ajemiua-secondary" />
              <div className="text-xl sm:text-2xl font-bold">10+</div>
              <div className="text-sm opacity-80">Espaces disponibles</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
