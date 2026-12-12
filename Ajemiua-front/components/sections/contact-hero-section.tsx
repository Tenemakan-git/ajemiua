import { MessageCircle, Mail, Phone, MapPin } from "lucide-react"

export function ContactHeroSection() {
  return (
    <section className="py-10 sm:py-16 bg-gradient-to-br from-ajemiua-primary to-ajemiua-accent text-ajemiua-primary-foreground">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-6 sm:space-y-8">
          <div className="space-y-4">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-balance">Contactez-Nous</h1>
            <p className="text-base sm:text-xl opacity-90 text-pretty max-w-3xl mx-auto">
              Rejoignez notre communauté, posez vos questions ou proposez vos idées
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 sm:gap-6 max-w-4xl mx-auto">
            <div className="flex flex-col items-center space-y-2">
              <MessageCircle className="h-6 w-6 sm:h-8 sm:w-8 text-ajemiua-secondary" />
              <div className="text-sm opacity-80">WhatsApp</div>
              <div className="text-sm sm:text-lg font-semibold">Réponse rapide</div>
            </div>
            <div className="flex flex-col items-center space-y-2">
              <Mail className="h-6 w-6 sm:h-8 sm:w-8 text-ajemiua-secondary" />
              <div className="text-sm opacity-80">Email</div>
              <div className="text-sm sm:text-lg font-semibold">24h max</div>
            </div>
            <div className="flex flex-col items-center space-y-2">
              <Phone className="h-6 w-6 sm:h-8 sm:w-8 text-ajemiua-secondary" />
              <div className="text-sm opacity-80">Téléphone</div>
              <div className="text-sm sm:text-lg font-semibold">Lun-Ven 9h-17h</div>
            </div>
            <div className="flex flex-col items-center space-y-2">
              <MapPin className="h-6 w-6 sm:h-8 sm:w-8 text-ajemiua-secondary" />
              <div className="text-sm opacity-80">Sur campus</div>
              <div className="text-sm sm:text-lg font-semibold">Rendez-vous</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
