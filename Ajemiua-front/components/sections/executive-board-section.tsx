import Image from "next/image"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Mail, Phone } from "lucide-react"
import type { ExecutiveMember } from "@/types"

// Données d'exemple pour le bureau exécutif
const executiveMembers: ExecutiveMember[] = [
  {
    id: "1",
    name: "Ahmed KONE",
    position: "Président",
    description: "Étudiant en Master de Gestion, passionné par le leadership et l'organisation communautaire.",
    image: "/placeholder.svg?height=300&width=300",
    email: "president@ajemiua.org",
  },
  {
    id: "2",
    name: "Fatima TRAORE",
    position: "Vice-Présidente",
    description: "Étudiante en Sciences Islamiques, spécialisée dans l'organisation d'événements éducatifs.",
    image: "/placeholder.svg?height=300&width=300",
    email: "vicepresident@ajemiua.org",
  },
  {
    id: "3",
    name: "Ibrahim OUATTARA",
    position: "Secrétaire Général",
    description: "Étudiant en Droit, responsable de la communication et de la documentation.",
    image: "/placeholder.svg?height=300&width=300",
    email: "secretaire@ajemiua.org",
  },
  {
    id: "4",
    name: "Aisha DIABATE",
    position: "Trésorière",
    description: "Étudiante en Comptabilité, gère les finances et les projets de l'association.",
    image: "/placeholder.svg?height=300&width=300",
    email: "tresorier@ajemiua.org",
  },
  {
    id: "5",
    name: "Omar SANGARE",
    position: "Responsable Activités",
    description: "Étudiant en Communication, coordonne les événements et activités culturelles.",
    image: "/placeholder.svg?height=300&width=300",
    email: "activites@ajemiua.org",
  },
  {
    id: "6",
    name: "Mariam COULIBALY",
    position: "Responsable Ressources",
    description: "Étudiante en Pédagogie, supervise les ressources éducatives et islamiques.",
    image: "/placeholder.svg?height=300&width=300",
    email: "ressources@ajemiua.org",
  },
]

export function ExecutiveBoardSection() {
  return (
    <section className="py-16 bg-ajemiua-muted">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-ajemiua-primary mb-4">Bureau Exécutif</h2>
          <p className="text-lg text-ajemiua-muted-foreground max-w-3xl mx-auto">
            Rencontrez l'équipe dirigeante qui œuvre quotidiennement pour le développement de notre association.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {executiveMembers.map((member) => (
            <Card key={member.id} className="hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader className="text-center pb-4">
                <div className="relative w-32 h-32 mx-auto mb-4">
                  <Image
                    src={member.image || "/placeholder.svg"}
                    alt={member.name}
                    fill
                    className="object-cover rounded-full border-4 border-ajemiua-primary/20"
                  />
                </div>
                <h3 className="text-xl font-semibold text-ajemiua-primary">{member.name}</h3>
                <p className="text-ajemiua-secondary font-medium">{member.position}</p>
              </CardHeader>
              <CardContent className="text-center space-y-4">
                <p className="text-ajemiua-muted-foreground leading-relaxed">{member.description}</p>

                <div className="flex justify-center space-x-4">
                  {member.email && (
                    <a
                      href={`mailto:${member.email}`}
                      className="inline-flex items-center justify-center w-10 h-10 bg-ajemiua-primary text-ajemiua-primary-foreground rounded-full hover:bg-ajemiua-accent transition-colors"
                    >
                      <Mail className="h-4 w-4" />
                    </a>
                  )}
                  {member.phone && (
                    <a
                      href={`tel:${member.phone}`}
                      className="inline-flex items-center justify-center w-10 h-10 bg-ajemiua-secondary text-ajemiua-secondary-foreground rounded-full hover:bg-ajemiua-primary transition-colors"
                    >
                      <Phone className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
