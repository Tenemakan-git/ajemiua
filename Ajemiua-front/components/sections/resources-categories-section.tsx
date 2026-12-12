import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BookOpen, Mic, FileText, Video, Headphones, Book } from "lucide-react"
import Link from "next/link"

const categories = [
  {
    icon: BookOpen,
    title: "Tajwid",
    description: "Règles de récitation coranique et exercices pratiques",
    color: "bg-ajemiua-primary",
    slug: "tajwid",
  },
  {
    icon: Book,
    title: "Fiqh",
    description: "Jurisprudence islamique et questions pratiques",
    color: "bg-ajemiua-secondary",
    slug: "fiqh",
  },
  {
    icon: FileText,
    title: "Aqida",
    description: "Croyance islamique et théologie",
    color: "bg-ajemiua-accent",
    slug: "aqida",
  },
  {
    icon: Mic,
    title: "Hadith",
    description: "Traditions prophétiques et leur interprétation",
    color: "bg-ajemiua-primary",
    slug: "hadith",
  },
  {
    icon: Video,
    title: "Coran",
    description: "Tafsir et études coraniques",
    color: "bg-ajemiua-secondary",
    slug: "coran",
  },
  {
    icon: Headphones,
    title: "Général",
    description: "Articles et ressources diverses",
    color: "bg-ajemiua-accent",
    slug: "general",
  },
]

export function ResourcesCategoriesSection() {
  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3 sm:mb-4">Catégories de Ressources</h2>
          <p className="text-base sm:text-lg text-gray-600 max-w-3xl mx-auto">
            Explorez nos ressources organisées par domaines d&apos;étude islamique pour faciliter votre apprentissage.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {categories.map((category, index) => (
            <Link key={index} href={`/resources?categorie=${category.slug}`} className="block">
              <Card className="hover:shadow-lg transition-all duration-300 hover:-translate-y-1 cursor-pointer">
                <CardHeader className="text-center pb-3 sm:pb-4">
                  <div
                    className={`inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 rounded-full ${category.color} text-white mx-auto mb-3 sm:mb-4`}
                  >
                    <category.icon className="h-6 w-6 sm:h-8 sm:w-8" />
                  </div>
                  <CardTitle className="text-lg sm:text-xl text-ajemiua-primary">{category.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-center">
                  <p className="text-sm sm:text-base text-gray-600 leading-relaxed">{category.description}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
