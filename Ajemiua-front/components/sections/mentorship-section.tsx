import Image from "next/image"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { GraduationCap, Star, MessageCircle, Calendar } from "lucide-react"

const mentors = [
  {
    id: "1",
    name: "Dr. Ahmed Kone",
    speciality: "Économie & Gestion",
    degree: "Doctorat en Sciences Économiques",
    experience: "8 ans d'enseignement",
    rating: 4.9,
    studentsHelped: 45,
    image: "/placeholder.svg?height=150&width=150",
    availability: "Disponible",
    nextSlot: new Date("2024-02-15T14:00:00"),
  },
  {
    id: "2",
    name: "Fatima Benali",
    speciality: "Informatique & Programmation",
    degree: "Master en Génie Logiciel",
    experience: "5 ans en développement",
    rating: 4.8,
    studentsHelped: 32,
    image: "/placeholder.svg?height=150&width=150",
    availability: "Disponible",
    nextSlot: new Date("2024-02-16T10:00:00"),
  },
  {
    id: "3",
    name: "Ibrahim Sangare",
    speciality: "Droit & Sciences Politiques",
    degree: "Master en Droit des Affaires",
    experience: "6 ans au barreau",
    rating: 4.7,
    studentsHelped: 28,
    image: "/placeholder.svg?height=150&width=150",
    availability: "Occupé",
    nextSlot: new Date("2024-02-20T16:00:00"),
  },
  {
    id: "4",
    name: "Mariam Traore",
    speciality: "Littérature & Langues",
    degree: "Agrégée de Lettres Modernes",
    experience: "10 ans d'enseignement",
    rating: 5.0,
    studentsHelped: 67,
    image: "/placeholder.svg?height=150&width=150",
    availability: "Disponible",
    nextSlot: new Date("2024-02-14T15:00:00"),
  },
]

export function MentorshipSection() {
  const getAvailabilityColor = (availability: string) => {
    switch (availability) {
      case "Disponible":
        return "bg-green-500 text-white"
      case "Occupé":
        return "bg-red-500 text-white"
      case "Absent":
        return "bg-gray-500 text-white"
      default:
        return "bg-gray-500 text-white"
    }
  }

  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3 sm:mb-4">Programme de Mentorat</h2>
          <p className="text-base sm:text-lg text-gray-600 max-w-3xl mx-auto">
            Bénéficiez de l'accompagnement personnalisé de nos mentors expérimentés pour réussir vos études et votre
            carrière.
          </p>
        </div>

        <div className="sm:hidden -mx-4 px-4 overflow-x-auto mb-10">
          <div className="flex flex-nowrap gap-4 pb-2 snap-x snap-mandatory">
            {mentors.map((mentor) => (
              <Card
                key={mentor.id}
                className="min-w-[320px] max-w-[320px] snap-start hover:shadow-lg transition-all duration-300"
              >
                <CardHeader className="text-center pb-4">
                  <div className="relative w-20 h-20 mx-auto mb-3">
                    <Image
                      src={mentor.image || "/placeholder.svg"}
                      alt={mentor.name}
                      fill
                      className="object-cover rounded-full border-4 border-ajemiua-primary/20"
                      sizes="80px"
                    />
                  </div>

                  <CardTitle className="text-base text-ajemiua-primary mb-2">{mentor.name}</CardTitle>

                  <Badge className={getAvailabilityColor(mentor.availability)}>{mentor.availability}</Badge>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div className="text-center">
                    <p className="font-medium text-ajemiua-secondary mb-1">{mentor.speciality}</p>
                    <p className="text-sm text-gray-600">{mentor.degree}</p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Expérience:</span>
                      <span className="font-medium">{mentor.experience}</span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Note:</span>
                      <div className="flex items-center">
                        <Star className="h-4 w-4 text-yellow-400 mr-1" />
                        <span className="font-medium">{mentor.rating}/5</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Étudiants aidés:</span>
                      <span className="font-medium">{mentor.studentsHelped}</span>
                    </div>
                  </div>

                  {mentor.availability === "Disponible" && (
                    <div className="pt-2 border-t border-gray-100">
                      <div className="flex items-center text-xs text-gray-500 mb-2">
                        <Calendar className="h-3 w-3 mr-1" />
                        Prochain créneau: {mentor.nextSlot.toLocaleDateString("fr-FR")} à{" "}
                        {mentor.nextSlot.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </div>
                  )}

                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      className="flex-1 bg-ajemiua-primary hover:bg-ajemiua-accent"
                      disabled={mentor.availability !== "Disponible"}
                    >
                      <MessageCircle className="h-4 w-4 mr-1" />
                      Contacter
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <div className="hidden sm:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-10 sm:mb-12">
          {mentors.map((mentor) => (
            <Card key={mentor.id} className="hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader className="text-center pb-4">
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-3 sm:mb-4">
                  <Image
                    src={mentor.image || "/placeholder.svg"}
                    alt={mentor.name}
                    fill
                    className="object-cover rounded-full border-4 border-ajemiua-primary/20"
                  />
                </div>

                <CardTitle className="text-base sm:text-lg text-ajemiua-primary mb-2">{mentor.name}</CardTitle>

                <Badge className={getAvailabilityColor(mentor.availability)}>{mentor.availability}</Badge>
              </CardHeader>

              <CardContent className="space-y-3">
                <div className="text-center">
                  <p className="font-medium text-ajemiua-secondary mb-1">{mentor.speciality}</p>
                  <p className="text-sm text-gray-600">{mentor.degree}</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Expérience:</span>
                    <span className="font-medium">{mentor.experience}</span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Note:</span>
                    <div className="flex items-center">
                      <Star className="h-4 w-4 text-yellow-400 mr-1" />
                      <span className="font-medium">{mentor.rating}/5</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Étudiants aidés:</span>
                    <span className="font-medium">{mentor.studentsHelped}</span>
                  </div>
                </div>

                {mentor.availability === "Disponible" && (
                  <div className="pt-2 border-t border-gray-100">
                    <div className="flex items-center text-xs text-gray-500 mb-2">
                      <Calendar className="h-3 w-3 mr-1" />
                      Prochain créneau: {mentor.nextSlot.toLocaleDateString("fr-FR")} à{" "}
                      {mentor.nextSlot.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </div>
                )}

                <div className="flex space-x-2">
                  <Button
                    size="sm"
                    className="flex-1 bg-ajemiua-primary hover:bg-ajemiua-accent"
                    disabled={mentor.availability !== "Disponible"}
                  >
                    <MessageCircle className="h-4 w-4 mr-1" />
                    Contacter
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Section informations sur le mentorat */}
        <div className="bg-ajemiua-muted rounded-2xl p-5 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <h3 className="text-xl sm:text-2xl font-bold text-ajemiua-primary mb-3 sm:mb-4">Comment fonctionne le mentorat ?</h3>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-ajemiua-primary text-ajemiua-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">
                    1
                  </div>
                  <div>
                    <h4 className="font-semibold text-ajemiua-primary">Choisissez votre mentor</h4>
                    <p className="text-ajemiua-muted-foreground">
                      Sélectionnez un mentor selon votre domaine d'étude et vos besoins.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-ajemiua-primary text-ajemiua-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">
                    2
                  </div>
                  <div>
                    <h4 className="font-semibold text-ajemiua-primary">Planifiez vos sessions</h4>
                    <p className="text-ajemiua-muted-foreground">
                      Organisez des rencontres régulières selon votre emploi du temps.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-ajemiua-primary text-ajemiua-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">
                    3
                  </div>
                  <div>
                    <h4 className="font-semibold text-ajemiua-primary">Progressez ensemble</h4>
                    <p className="text-ajemiua-muted-foreground">
                      Bénéficiez de conseils personnalisés et d'un suivi régulier.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-center">
              <div className="bg-white rounded-xl p-6 shadow-lg">
                <GraduationCap className="h-16 w-16 text-ajemiua-primary mx-auto mb-4" />
                <h4 className="text-xl font-bold text-ajemiua-primary mb-2">Mentorat Gratuit</h4>
                <p className="text-ajemiua-muted-foreground mb-4">
                  Tous nos services de mentorat sont entièrement gratuits pour les membres de l'AJEMIUA.
                </p>
                <Button className="w-full sm:w-auto bg-ajemiua-primary hover:bg-ajemiua-accent">Devenir membre</Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
