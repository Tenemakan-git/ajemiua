import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BookOpen, Users, GraduationCap, Heart, Mic, Calendar } from "lucide-react"

const categories = [
  {
    icon: BookOpen,
    title: "Conférences Islamiques",
    description: "Conférences sur les sciences islamiques, le Coran et la Sunna",
    color: "bg-ajemiua-primary",
    count: "15+ par an",
  },
  {
    icon: GraduationCap,
    title: "Cours et Formations",
    description: "Cours de Tajwid, Fiqh, Aqida et langue arabe",
    color: "bg-ajemiua-secondary",
    count: "20+ sessions",
  },
  {
    icon: Heart,
    title: "Projets Sociaux",
    description: "Actions caritatives et projets d'entraide communautaire",
    color: "bg-ajemiua-accent",
    count: "10+ projets",
  },
  {
    icon: Users,
    title: "Événements Culturels",
    description: "Célébrations religieuses et activités culturelles",
    color: "bg-ajemiua-primary",
    count: "8+ événements",
  },
  {
    icon: Mic,
    title: "Débats et Discussions",
    description: "Forums de discussion sur des sujets contemporains",
    color: "bg-ajemiua-secondary",
    count: "12+ sessions",
  },
  {
    icon: Calendar,
    title: "Activités Régulières",
    description: "Prières collectives, cercles d'étude et rencontres",
    color: "bg-ajemiua-accent",
    count: "Hebdomadaire",
  },
]

export function EventCategoriesSection() {
  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Types d'Activités</h2>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto">
            Nous organisons une variété d'activités pour répondre aux besoins spirituels, académiques et sociaux de nos
            membres.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((category, index) => (
            <Card key={index} className="hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader className="text-center pb-4">
                <div
                  className={`inline-flex items-center justify-center w-16 h-16 rounded-full ${category.color} text-white mx-auto mb-4`}
                >
                  <category.icon className="h-8 w-8" />
                </div>
                <CardTitle className="text-xl text-ajemiua-primary">{category.title}</CardTitle>
                <div className="text-sm text-ajemiua-secondary font-medium">{category.count}</div>
              </CardHeader>
              <CardContent className="text-center">
                <p className="text-gray-600 leading-relaxed">{category.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
