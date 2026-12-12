import { Calendar, Users, MapPin, Clock } from "lucide-react"

export function ActivitiesHeroSection() {
  return (
    <section className="py-16 bg-ajemiua-primary to-ajemiua-primary text-ajemiua-primary-foreground">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-8">
          <div className="space-y-4">
            <h1 className="text-4xl lg:text-5xl font-bold leading-tight text-balance">Nos Activités & Événements</h1>
            <p className="text-xl opacity-90 text-pretty max-w-3xl mx-auto">
              Découvrez notre riche programme d'activités conçu pour enrichir votre parcours étudiant et spirituel
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
            <div className="flex flex-col items-center space-y-2">
              <Calendar className="h-8 w-8 text-ajemiua-secondary" />
              <div className="text-2xl font-bold">50+</div>
              <div className="text-sm opacity-80">Événements par an</div>
            </div>
            <div className="flex flex-col items-center space-y-2">
              <Users className="h-8 w-8 text-ajemiua-secondary" />
              <div className="text-2xl font-bold">3000+</div>
              <div className="text-sm opacity-80">Participants</div>
            </div>
            <div className="flex flex-col items-center space-y-2">
              <MapPin className="h-8 w-8 text-ajemiua-secondary" />
              <div className="text-2xl font-bold">5</div>
              <div className="text-sm opacity-80">Campus IUA</div>
            </div>
            <div className="flex flex-col items-center space-y-2">
              <Clock className="h-8 w-8 text-ajemiua-secondary" />
              <div className="text-2xl font-bold">24/7</div>
              <div className="text-sm opacity-80">Disponibilité</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
