"use client"

import { useCallback, useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Download, Eye, Loader2 } from "lucide-react"
import { DataService } from "@/lib/api/data"
import type { RessourceIslamique } from "@/types"

export function FeaturedResourcesSection() {
  const [ressources, setRessources] = useState<RessourceIslamique[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [resourceDetails, setResourceDetails] = useState<Record<number, RessourceIslamique>>({})

  useEffect(() => {
    const fetchRessources = async () => {
      try {
        setIsLoading(true)
        const data = await DataService.getRessourcesIslamiques()
        const featured = data
          .filter((r) => (r.statut || "publie") === "publie")
          .filter((r) => Boolean(r.is_featured))
          .slice(0, 3)
        setRessources(featured)
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : undefined
        setError(message || "Erreur lors du chargement des ressources")
      } finally {
        setIsLoading(false)
      }
    }

    fetchRessources()
  }, [])

  const ensureResourceDetails = useCallback(
    async (resource: RessourceIslamique) => {
      if (resourceDetails[resource.id]) return resourceDetails[resource.id]
      const hasFilesInfo = Boolean(resource.fichier) || Boolean(resource.files?.length)
      if (hasFilesInfo) return resource

      const detail = await DataService.getRessourceIslamique(resource.id)
      setResourceDetails((prev) => ({ ...prev, [resource.id]: detail }))
      return detail
    },
    [resourceDetails]
  )

  const openResource = useCallback(
    async (resource: RessourceIslamique) => {
      const enriched = await ensureResourceDetails(resource)
      if (enriched.url) {
        window.open(enriched.url, "_blank")
        return
      }
      const firstFile = enriched.files?.[0]?.fichier || enriched.fichier
      if (firstFile) {
        window.open(DataService.getMediaUrl(firstFile), "_blank")
        return
      }
    },
    [ensureResourceDetails]
  )

  const downloadFirstFile = useCallback(
    async (resource: RessourceIslamique) => {
      const enriched = await ensureResourceDetails(resource)
      const firstFile = enriched.files?.[0]?.fichier || enriched.fichier
      if (!firstFile) return
      const link = document.createElement("a")
      link.href = DataService.getMediaUrl(firstFile)
      link.download = enriched.titre
      link.click()
    },
    [ensureResourceDetails]
  )
  const getTypeColor = (type: string) => {
    switch (type) {
      case "pdf":
        return "bg-red-500 text-white"
      case "video":
        return "bg-blue-500 text-white"
      case "audio":
        return "bg-green-500 text-white"
      case "article":
        return "bg-purple-500 text-white"
      default:
        return "bg-gray-500 text-white"
    }
  }

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "tajwid":
        return "bg-ajemiua-primary text-ajemiua-primary-foreground"
      case "fiqh":
        return "bg-ajemiua-secondary text-ajemiua-secondary-foreground"
      case "aqida":
        return "bg-ajemiua-accent text-ajemiua-accent-foreground"
      default:
        return "bg-gray-500 text-white"
    }
  }

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case "tajwid":
        return "Tajwid"
      case "fiqh":
        return "Fiqh"
      case "aqida":
        return "Aqida"
      case "hadith":
        return "Hadith"
      case "coran":
        return "Coran"
      case "general":
        return "Général"
      default:
        return "Ressource"
    }
  }

  if (isLoading) {
    return (
      <section className="py-12 sm:py-16 bg-ajemiua-muted">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 sm:mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-ajemiua-primary mb-3 sm:mb-4">Ressources en Vedette</h2>
            <p className="text-base sm:text-lg text-ajemiua-muted-foreground max-w-3xl mx-auto">
              Découvrez nos ressources les plus populaires et récemment ajoutées.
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
    <section className="py-12 sm:py-16 bg-ajemiua-muted">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-ajemiua-primary mb-3 sm:mb-4">Ressources en Vedette</h2>
          <p className="text-base sm:text-lg text-ajemiua-muted-foreground max-w-3xl mx-auto">
            Découvrez nos ressources les plus populaires et récemment ajoutées.
          </p>
        </div>

        {error ? (
          <div className="text-center py-12">
            <p className="text-amber-800">{error}</p>
          </div>
        ) : ressources.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600">Aucune ressource disponible pour le moment.</p>
          </div>
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-8">
            {ressources.map((resource) => (
            <Card key={resource.id} className="hover:shadow-lg transition-all duration-300 hover:-translate-y-1">
              <CardHeader className="space-y-3">
                <div className="flex items-center justify-between">
                    <Badge className={getTypeColor(resource.type)}>{resource.type.toUpperCase()}</Badge>
                    <Badge className={getCategoryColor(resource.categorie || "general")}>{getCategoryLabel(resource.categorie || "general")}</Badge>
                </div>

                  <CardTitle className="text-base sm:text-lg leading-tight text-ajemiua-primary">{resource.titre}</CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                  <p className="text-ajemiua-muted-foreground leading-relaxed">
                    {resource.description ||
                      ((resource.contenu || "").length > 150
                        ? (resource.contenu || "").substring(0, 150) + "..."
                        : resource.contenu || "")}
                  </p>

                <div className="flex flex-col sm:flex-row sm:space-x-2 gap-2 sm:gap-0">
                    <Button 
                      size="sm" 
                      className="flex-1 bg-ajemiua-primary hover:bg-ajemiua-accent"
                      onClick={() => void openResource(resource)}
                    >
                    <Eye className="h-4 w-4 mr-2" />
                    Ouvrir
                  </Button>
                    {resource.type !== "article" && (
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="flex-1 bg-transparent"
                        onClick={() => void downloadFirstFile(resource)}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Télécharger
                      </Button>
                    )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        )}
      </div>
    </section>
  )
}
