import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Users, Calendar, MapPin, Clock } from "lucide-react"

const studyGroups = [
  {
    id: "1",
    subject: "Mathématiques Avancées",
    level: "L2-L3",
    participants: 8,
    maxParticipants: 12,
    schedule: "Mercredi 18h-20h",
    location: "Salle 301 - Bâtiment A",
    coordinator: "Ahmed Kone",
    nextSession: new Date("2024-02-14"),
    status: "open",
  },
  {
    id: "2",
    subject: "Économie Internationale",
    level: "M1-M2",
    participants: 6,
    maxParticipants: 10,
    schedule: "Vendredi 16h-18h",
    location: "Salle 205 - Bâtiment B",
    coordinator: "Fatima Traore",
    nextSession: new Date("2024-02-16"),
    status: "open",
  },
  {
    id: "3",
    subject: "Programmation Java",
    level: "L3-M1",
    participants: 10,
    maxParticipants: 10,
    schedule: "Samedi 14h-17h",
    location: "Labo Informatique",
    coordinator: "Ibrahim Sangare",
    nextSession: new Date("2024-02-17"),
    status: "full",
  },
  {
    id: "4",
    subject: "Droit des Affaires",
    level: "L3-M1",
    participants: 5,
    maxParticipants: 8,
    schedule: "Jeudi 17h-19h",
    location: "Salle 102 - Bâtiment C",
    coordinator: "Mariam Coulibaly",
    nextSession: new Date("2024-02-15"),
    status: "open",
  },
]

export function StudyGroupsSection() {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "open":
        return "bg-green-500 text-white"
      case "full":
        return "bg-red-500 text-white"
      case "closed":
        return "bg-gray-500 text-white"
      default:
        return "bg-gray-500 text-white"
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "open":
        return "Places disponibles"
      case "full":
        return "Complet"
      case "closed":
        return "Fermé"
      default:
        return "Statut inconnu"
    }
  }

  return (
    <section className="py-12 sm:py-16 bg-ajemiua-muted">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-ajemiua-primary mb-3 sm:mb-4">Groupes d'Étude</h2>
          <p className="text-base sm:text-lg text-ajemiua-muted-foreground max-w-3xl mx-auto">
            Rejoignez nos groupes d'étude collaboratifs pour approfondir vos connaissances et partager vos expériences.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {studyGroups.map((group) => (
            <Card key={group.id} className="hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg sm:text-xl text-ajemiua-primary mb-2">{group.subject}</CardTitle>
                    <Badge variant="outline" className="mb-2">
                      Niveau {group.level}
                    </Badge>
                  </div>
                  <Badge className={getStatusColor(group.status)}>{getStatusLabel(group.status)}</Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center text-sm">
                    <Users className="h-4 w-4 mr-2 text-ajemiua-primary" />
                    <span>
                      {group.participants}/{group.maxParticipants} participants
                    </span>
                  </div>

                  <div className="flex items-center text-sm">
                    <Clock className="h-4 w-4 mr-2 text-ajemiua-primary" />
                    <span className="break-words">{group.schedule}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center text-sm">
                    <MapPin className="h-4 w-4 mr-2 text-ajemiua-primary" />
                    <span className="break-words">{group.location}</span>
                  </div>

                  <div className="flex items-center text-sm">
                    <Calendar className="h-4 w-4 mr-2 text-ajemiua-primary" />
                    <span className="break-words">Prochaine session: {group.nextSession.toLocaleDateString("fr-FR")}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-ajemiua-primary/10">
                  <p className="text-sm text-ajemiua-muted-foreground mb-3">
                    <span className="font-medium">Coordinateur:</span> {group.coordinator}
                  </p>

                  <Button
                    className="w-full bg-ajemiua-primary hover:bg-ajemiua-accent"
                    disabled={group.status === "full"}
                  >
                    {group.status === "full" ? "Groupe complet" : "Rejoindre le groupe"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="text-center mt-12">
          <Button
            variant="outline"
            size="lg"
            className="w-full sm:w-auto border-ajemiua-primary text-ajemiua-primary hover:bg-ajemiua-primary hover:text-ajemiua-primary-foreground bg-transparent"
          >
            Proposer un nouveau groupe d'étude
          </Button>
        </div>
      </div>
    </section>
  )
}
