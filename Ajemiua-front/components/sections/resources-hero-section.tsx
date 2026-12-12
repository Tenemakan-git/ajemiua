import { BookOpen, Download, Users, Star } from "lucide-react"

export function ResourcesHeroSection() {
  return (
    <section className="py-10 sm:py-16 bg-gradient-to-br from-ajemiua-primary to-ajemiua-accent text-ajemiua-primary-foreground">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-7 sm:space-y-8">
          <div className="space-y-3 sm:space-y-4">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-balance">Ressources Islamiques</h1>
            <p className="text-base sm:text-xl opacity-90 text-pretty max-w-3xl mx-auto">
              Enrichissez vos connaissances avec notre bibliothèque complète de ressources islamiques
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 max-w-4xl mx-auto">
            <div className="flex flex-col items-center space-y-1.5 sm:space-y-2">
              <BookOpen className="h-7 w-7 sm:h-8 sm:w-8 text-ajemiua-secondary" />
              <div className="text-xl sm:text-2xl font-bold">100+</div>
              <div className="text-sm opacity-80">Articles & Cours</div>
            </div>
            <div className="flex flex-col items-center space-y-1.5 sm:space-y-2">
              <Download className="h-7 w-7 sm:h-8 sm:w-8 text-ajemiua-secondary" />
              <div className="text-xl sm:text-2xl font-bold">50+</div>
              <div className="text-sm opacity-80">PDF Téléchargeables</div>
            </div>
            <div className="flex flex-col items-center space-y-1.5 sm:space-y-2">
              <Users className="h-7 w-7 sm:h-8 sm:w-8 text-ajemiua-secondary" />
              <div className="text-xl sm:text-2xl font-bold">500+</div>
              <div className="text-sm opacity-80">Utilisateurs actifs</div>
            </div>
            <div className="flex flex-col items-center space-y-1.5 sm:space-y-2">
              <Star className="h-7 w-7 sm:h-8 sm:w-8 text-ajemiua-secondary" />
              <div className="text-xl sm:text-2xl font-bold">5</div>
              <div className="text-sm opacity-80">Catégories principales</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
