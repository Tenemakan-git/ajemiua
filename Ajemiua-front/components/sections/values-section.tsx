import { Card, CardContent } from "@/components/ui/card"
import { Heart, Users, BookOpen, Star, Handshake, Shield } from "lucide-react"

const values = [
  {
    icon: Heart,
    title: "Fraternité",
    description: "Cultiver l'amour et la solidarité entre les membres de notre communauté",
  },
  {
    icon: BookOpen,
    title: "Savoir",
    description: "Promouvoir l'apprentissage continu et l'excellence académique",
  },
  {
    icon: Users,
    title: "Entraide",
    description: "Soutenir nos frères et sœurs dans leurs défis académiques et personnels",
  },
  {
    icon: Star,
    title: "Excellence",
    description: "Viser l'excellence dans tous nos projets et activités",
  },
  {
    icon: Handshake,
    title: "Respect",
    description: "Respecter la diversité et promouvoir le dialogue interculturel",
  },
  {
    icon: Shield,
    title: "Intégrité",
    description: "Agir avec honnêteté et transparence dans toutes nos actions",
  },
]

export function ValuesSection() {
  return (
    <section className="py-12 sm:py-16 bg-ajemiua-muted">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-ajemiua-primary mb-3 sm:mb-4">Nos Valeurs Islamiques</h2>
          <p className="text-base sm:text-lg text-ajemiua-muted-foreground max-w-3xl mx-auto">
            Ces valeurs guident nos actions et définissent notre identité en tant qu'association étudiante musulmane.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {values.map((value, index) => (
            <Card
              key={index}
              className="hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border-ajemiua-primary/10"
            >
              <CardContent className="p-5 sm:p-6 text-center">
                <div className="inline-flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-ajemiua-primary text-ajemiua-primary-foreground rounded-full mb-4">
                  <value.icon className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-ajemiua-primary mb-2">{value.title}</h3>
                <p className="text-sm sm:text-base text-ajemiua-muted-foreground leading-relaxed">{value.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
