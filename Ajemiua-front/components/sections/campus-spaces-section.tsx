"use client"

import Image from "next/image"
import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { MapPin, Users, Wifi, Car, Accessibility, WashingMachine } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { PrayerSpace } from "@/types"
import { DataService } from "@/lib/api/data"

export function CampusSpacesSection() {
  const [prayerSpaces, setPrayerSpaces] = useState<PrayerSpace[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true)
        const data = await DataService.getPrayerSpaces()
        setPrayerSpaces(data)
      } catch {
        setPrayerSpaces([])
      } finally {
        setIsLoading(false)
      }
    }

    load()
  }, [])

  const getFacilityIcon = (facility: string) => {
    switch (facility.toLowerCase()) {
      case "parking":
        return Car
      case "wifi":
        return Wifi
      case "accès 24h/24":
        return Accessibility
      case "ablutions":
        return WashingMachine
      default:
        return Users
    }
  }

  return (
    <section className="py-12 sm:py-16 bg-ajemiua-muted">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-ajemiua-primary mb-3 sm:mb-4">Espaces par Campus</h2>
          <p className="text-base sm:text-lg text-ajemiua-muted-foreground max-w-3xl mx-auto">
            Découvrez les mosquées et espaces de prière disponibles sur chaque campus de l'IUA.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-8">
          {isLoading ? (
            <div className="lg:col-span-2 text-center text-sm text-ajemiua-muted-foreground">
              Chargement des espaces de prière...
            </div>
          ) : null}
          {prayerSpaces.map((space) => (
            <Card key={space.id} className="hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              {/* <div className="relative h-48">
                <Image
                  src={space.images[0] || "/placeholder.svg"}
                  alt={space.name}
                  fill
                  className="object-cover rounded-t-lg"
                />
                <div className="absolute top-4 left-4">
                  <Badge className="bg-ajemiua-primary text-ajemiua-primary-foreground">{space.campus}</Badge>
                </div>
              </div> */}

              <CardHeader>
                <CardTitle className="text-lg sm:text-xl text-ajemiua-primary">{space.name}</CardTitle>
                <div className="flex items-center text-sm text-ajemiua-muted-foreground">
                  <MapPin className="h-4 w-4 mr-2" />
                  <span className="break-words">{space.location}</span>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <p className="text-sm sm:text-base text-ajemiua-muted-foreground leading-relaxed">{space.description}</p>

                {space.map_url ? (
                  <div>
                    <Button asChild variant="outline" className="bg-transparent">
                      <a href={space.map_url} target="_blank" rel="noreferrer">
                        Voir sur Google Maps
                      </a>
                    </Button>
                  </div>
                ) : null}

                <div className="flex items-center justify-between">
                  <div className="flex items-center text-sm">
                    <Users className="h-4 w-4 mr-2 text-ajemiua-primary" />
                    <span>Capacité: {space.capacity} personnes</span>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-ajemiua-primary mb-2">Équipements disponibles:</h4>
                  <div className="flex flex-wrap gap-2">
                    {(space.facilities || []).map((facility, index) => {
                      const IconComponent = getFacilityIcon(facility)
                      return (
                        <Badge key={index} variant="outline" className="flex items-center space-x-1 text-xs sm:text-sm">
                          <IconComponent className="h-3 w-3" />
                          <span>{facility}</span>
                        </Badge>
                      )
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
