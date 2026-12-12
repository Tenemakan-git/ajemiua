"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Calendar, MapPin, Clock, Users, SearchX, Loader2 } from "lucide-react"
import { motion } from "framer-motion"
import { FadeIn } from "@/components/animations/fade-in"
import { StaggerChildren, staggerItem } from "@/components/animations/stagger-children"
import { HoverLift } from "@/components/animations/hover-lift"
import { DataService } from "@/lib/api/data"
import type { Evenement } from "@/types"

export function UpcomingEventsSection() {
  const [evenements, setEvenements] = useState<Evenement[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchEvenements = async () => {
      try {
        setIsLoading(true)
        const data = await DataService.getEvenements()
        // Filtrer les événements à venir et trier par date
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const upcoming = data
          .filter((evt) => new Date(evt.date) >= today)
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        setEvenements(upcoming.slice(0, 6)) // Limiter à 6 événements
      } catch (err: any) {
        setError(err.message || "Erreur lors du chargement des événements")
        console.error("Erreur:", err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchEvenements()
  }, [])
  const getCategoryColor = (type: string) => {
    switch (type?.toLowerCase()) {
      case "conference":
      case "conférence":
        return "bg-ajemiua-primary text-ajemiua-primary-foreground"
      case "cours":
        return "bg-ajemiua-secondary text-ajemiua-secondary-foreground"
      case "social":
        return "bg-ajemiua-accent text-ajemiua-accent-foreground"
      case "culturel":
        return "bg-purple-500 text-white"
      default:
        return "bg-gray-500 text-white"
    }
  }

  const getCategoryLabel = (type: string) => {
    if (!type) return "Événement"
    return type.charAt(0).toUpperCase() + type.slice(1)
  }

  if (isLoading) {
    return (
      <section className="py-16 bg-ajemiua-muted">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-ajemiua-primary mb-4">Événements à Venir</h2>
            <p className="text-lg text-ajemiua-muted-foreground max-w-3xl mx-auto">
              Ne manquez pas nos prochains événements ! Inscrivez-vous dès maintenant pour participer.
            </p>
          </div>
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-ajemiua-primary" />
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="py-16 bg-ajemiua-muted">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-ajemiua-primary mb-4">Événements à Venir</h2>
          <p className="text-lg text-ajemiua-muted-foreground max-w-3xl mx-auto">
            Ne manquez pas nos prochains événements ! Inscrivez-vous dès maintenant pour participer.
          </p>
        </div>

        {error ? (
          <div className="text-center py-12">
            <p className="text-amber-800">{error}</p>
          </div>
        ) : evenements.length === 0 ? (
          <FadeIn>
            <div className="text-center py-12">
              <p className="text-gray-600">Aucun événement prévu pour le moment.</p>
              <SearchX className="h-8 w-6" />
              Aucun événement à venir pour le moment !
            </div>
          </FadeIn>
        ) : (
          <StaggerChildren className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
            {evenements.map((event) => (
              <motion.div key={event.id} variants={staggerItem}>
                <HoverLift>
                  <Card className="hover:shadow-lg transition-all duration-300">
                {event.media && (
                <div className="relative h-48">
                  <Image
                      src={DataService.getMediaUrl(event.media)}
                      alt={event.titre}
                    fill
                    className="object-cover rounded-t-lg"
                  />
                </div>
              )}

              <CardHeader className="space-y-3">
                <div className="flex items-center justify-between">
                    <Badge className={getCategoryColor(event.type)}>{getCategoryLabel(event.type)}</Badge>
                </div>

                  <CardTitle className="text-lg leading-tight text-ajemiua-primary">{event.titre}</CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                <p className="text-ajemiua-muted-foreground leading-relaxed">{event.description}</p>

                <div className="space-y-2">
                  <div className="flex items-center text-sm text-ajemiua-muted-foreground">
                    <Calendar className="h-4 w-4 mr-2 text-ajemiua-primary" />
                      {new Date(event.date).toLocaleDateString("fr-FR", {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </div>
                </div>

                <Button className="w-full bg-ajemiua-primary hover:bg-ajemiua-accent">
                    Plus d'infos
                </Button>
              </CardContent>
            </Card>
            </HoverLift>
          </motion.div>
          ))}
      </StaggerChildren>
    )}
      </div>
    </section>
  )
}
