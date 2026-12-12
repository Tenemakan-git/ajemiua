"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Eye,
  Calendar,
  User,
  Search,
  Filter,
  Loader2,
  ChevronDown,
  ExternalLink,
  FileText,
  Video,
  Headphones,
  BookOpen,
} from "lucide-react"
import { DataService } from "@/lib/api/data"
import type { RessourceIslamique } from "@/types"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useSearchParams } from "next/navigation"

export function ResourcesLibrarySection() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [selectedType, setSelectedType] = useState("all")

  const [resources, setResources] = useState<RessourceIslamique[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [readingResource, setReadingResource] = useState<RessourceIslamique | null>(null)

  const [resourceDetails, setResourceDetails] = useState<Record<number, RessourceIslamique>>({})
  const [loadingFilesForId, setLoadingFilesForId] = useState<number | null>(null)
  const [openFilesMenuId, setOpenFilesMenuId] = useState<number | null>(null)

  const PAGE_SIZE = 3
  const [currentPage, setCurrentPage] = useState(1)

  const searchParams = useSearchParams()

  const fetchResources = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      const data = await DataService.getRessourcesIslamiques()
      const published = data.filter((r) => (r.statut || "publie") === "publie")
      setResources(published)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : undefined
      setError(message || "Erreur lors du chargement des ressources")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchResources()
  }, [fetchResources])

  useEffect(() => {
    const cat = searchParams.get("categorie")
    const type = searchParams.get("type")
    if (cat) setSelectedCategory(cat)
    if (type) setSelectedType(type)
  }, [searchParams])

  const filteredResources = useMemo(() => {
    return resources.filter((resource) => {
      const titre = resource.titre || ""
      const description = resource.description || ""
      const contenu = resource.contenu || ""

      const matchesSearch =
        titre.toLowerCase().includes(searchTerm.toLowerCase()) ||
        description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        contenu.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesCategory =
        selectedCategory === "all" || resource.categorie === selectedCategory
      const matchesType = selectedType === "all" || resource.type === selectedType

      return matchesSearch && matchesCategory && matchesType
    })
  }, [resources, searchTerm, selectedCategory, selectedType])

  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, selectedCategory, selectedType, resources])

  const totalPages = Math.max(1, Math.ceil(filteredResources.length / PAGE_SIZE))
  const clampedCurrentPage = Math.min(currentPage, totalPages)

  useEffect(() => {
    if (clampedCurrentPage !== currentPage) {
      setCurrentPage(clampedCurrentPage)
    }
  }, [clampedCurrentPage, currentPage])

  const paginatedResources = useMemo(() => {
    const start = (clampedCurrentPage - 1) * PAGE_SIZE
    return filteredResources.slice(start, start + PAGE_SIZE)
  }, [clampedCurrentPage, filteredResources])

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

  const openPrimaryResource = useCallback(
    async (resource: RessourceIslamique) => {
      const enriched = await ensureResourceDetails(resource)

      const firstFile = enriched.files?.[0]?.fichier || enriched.fichier
      if (firstFile) {
        window.open(DataService.getMediaUrl(firstFile), "_blank")
        return
      }
      if ((enriched.contenu || "").trim()) {
        setReadingResource(enriched)
        return
      }
      if (enriched.url) {
        window.open(enriched.url, "_blank")
      }
    },
    [ensureResourceDetails]
  )

  const openExternalUrl = (resource: RessourceIslamique) => {
    if (!resource.url) return
    window.open(resource.url, "_blank")
  }

  const openFile = (path: string) => {
    window.open(DataService.getMediaUrl(path), "_blank")
  }

  const preloadFiles = useCallback(
    async (resource: RessourceIslamique) => {
      if (resourceDetails[resource.id]) return
      try {
        setLoadingFilesForId(resource.id)
        const detail = await DataService.getRessourceIslamique(resource.id)
        setResourceDetails((prev) => ({ ...prev, [resource.id]: detail }))
      } finally {
        setLoadingFilesForId((prev) => (prev === resource.id ? null : prev))
      }
    },
    [resourceDetails]
  )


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

  const getOpenActionLabel = (type: RessourceIslamique["type"]) => {
    switch (type) {
      case "article":
        return "Lire"
      case "pdf":
        return "Voir"
      case "video":
        return "Regarder"
      case "audio":
        return "Écouter"
      default:
        return "Ouvrir"
    }
  }

  const getExternalDomainLabel = (url: string) => {
    try {
      const parsed = new URL(url)
      return parsed.hostname
    } catch {
      return url
    }
  }

  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3 sm:mb-4">Bibliothèque Complète</h2>
          <p className="text-base sm:text-lg text-gray-600 max-w-3xl mx-auto">
            Parcourez toutes nos ressources ou utilisez les filtres pour trouver exactement ce que vous cherchez.
          </p>
        </div>

        {/* Filtres et recherche */}
        <div className="mb-8 space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Rechercher une ressource..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-full sm:w-40">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Catégorie" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes catégories</SelectItem>
                  <SelectItem value="tajwid">Tajwid</SelectItem>
                  <SelectItem value="fiqh">Fiqh</SelectItem>
                  <SelectItem value="aqida">Aqida</SelectItem>
                  <SelectItem value="hadith">Hadith</SelectItem>
                  <SelectItem value="coran">Coran</SelectItem>
                  <SelectItem value="general">Général</SelectItem>
                </SelectContent>
              </Select>

              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger className="w-full sm:w-32">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous types</SelectItem>
                  <SelectItem value="article">Article</SelectItem>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="video">Vidéo</SelectItem>
                  <SelectItem value="audio">Audio</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Liste des ressources */}
        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-ajemiua-primary" />
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-amber-800">{error}</p>
          </div>
        ) : (
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {paginatedResources.map((resource) => {
                  const detailed = resourceDetails[resource.id]
                  const fileCount =
                    resource.files_count ?? detailed?.files?.length ?? (resource.fichier ? 1 : 0)
                  const hasMultipleFiles = fileCount > 1
                  const hasExternalUrl = Boolean(resource.url)
                  const dateLabel =
                    resource.date_publication || resource.created_at || resource.updated_at
                  const coverSrc = resource.image_couverture
                    ? resource.image_couverture.startsWith("http")
                      ? resource.image_couverture
                      : DataService.getMediaUrl(resource.image_couverture)
                    : null

                  const coverTheme = (() => {
                    switch (resource.type) {
                      case "pdf":
                        return {
                          wrapperClass:
                            "bg-gradient-to-br from-red-50 to-red-100 text-red-700",
                          Icon: FileText,
                          label: "PDF",
                        }
                      case "video":
                        return {
                          wrapperClass:
                            "bg-gradient-to-br from-blue-50 to-blue-100 text-blue-700",
                          Icon: Video,
                          label: "VIDÉO",
                        }
                      case "audio":
                        return {
                          wrapperClass:
                            "bg-gradient-to-br from-emerald-50 to-emerald-100 text-emerald-700",
                          Icon: Headphones,
                          label: "AUDIO",
                        }
                      case "article":
                      default:
                        return {
                          wrapperClass:
                            "bg-gradient-to-br from-slate-50 to-slate-100 text-slate-700",
                          Icon: BookOpen,
                          label: "ARTICLE",
                        }
                    }
                  })()

                  return (
                <Card
                  key={resource.id}
                  className="hover:shadow-md transition-shadow h-[430px] sm:h-[470px]"
                >
                  <CardContent className="p-4 sm:p-6 h-full flex flex-col">
                    <div className="relative w-full aspect-[16/9] overflow-hidden rounded-lg mb-4 bg-ajemiua-muted">
                      {coverSrc ? (
                        <Image
                          src={coverSrc}
                          alt={resource.titre || "Couverture"}
                          fill
                          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                          className="object-cover"
                        />
                      ) : (
                        <div
                          className={`absolute inset-0 flex flex-col items-center justify-center gap-2 ${coverTheme.wrapperClass}`}
                        >
                          <coverTheme.Icon className="h-10 w-10" />
                          <div className="text-xs font-semibold tracking-wider">
                            {coverTheme.label}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <Badge className={getTypeColor(resource.type)}>
                          {resource.type.toUpperCase()}
                        </Badge>
                        <Badge variant="outline">
                          {getCategoryLabel(resource.categorie || "general")}
                        </Badge>
                        {fileCount > 0 && (
                          <Badge variant="secondary">
                            {fileCount} {fileCount > 1 ? "fichiers" : "fichier"}
                          </Badge>
                        )}
                      </div>

                      {dateLabel && (
                        <div className="flex items-center text-xs sm:text-sm text-gray-500 shrink-0">
                          <Calendar className="h-4 w-4 mr-1" />
                          {new Date(dateLabel).toLocaleDateString("fr-FR")}
                        </div>
                      )}
                    </div>

                    <h4 className="text-base sm:text-lg font-semibold text-ajemiua-primary mb-2 break-words line-clamp-2">
                      {resource.titre}
                    </h4>

                    <p className="text-sm sm:text-base text-gray-600 mb-3 line-clamp-3">
                      {resource.description ||
                        ((resource.contenu || "").length > 140
                          ? (resource.contenu || "").slice(0, 140) + "..."
                          : resource.contenu || "")}
                    </p>

                    {resource.url && (
                      <div className="flex items-center gap-1.5 text-xs sm:text-sm text-gray-500 mb-3">
                        <ExternalLink className="h-4 w-4" />
                        <span className="truncate">{getExternalDomainLabel(resource.url)}</span>
                      </div>
                    )}

                    {resource.auteur_nom && (
                      <div className="flex items-center text-xs sm:text-sm text-gray-500">
                        <User className="h-4 w-4 mr-1" />
                        {resource.auteur_nom}
                      </div>
                    )}

                    <div className="mt-auto pt-4 border-t flex flex-col sm:flex-row gap-2">
                      {!hasMultipleFiles && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full sm:flex-1"
                          onClick={() => void openPrimaryResource(resource)}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          {getOpenActionLabel(resource.type)}
                        </Button>
                      )}

                      {!hasMultipleFiles && hasExternalUrl && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full sm:flex-1"
                          onClick={() => openExternalUrl(resource)}
                        >
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Lien externe
                        </Button>
                      )}

                      {hasMultipleFiles && hasExternalUrl && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full sm:flex-1"
                          onClick={() => openExternalUrl(resource)}
                        >
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Lien externe
                        </Button>
                      )}

                      {hasMultipleFiles && (
                        <DropdownMenu
                          open={openFilesMenuId === resource.id}
                          onOpenChange={(open) => {
                            if (open) {
                              setOpenFilesMenuId(resource.id)
                              void preloadFiles(resource)
                            } else {
                              setOpenFilesMenuId((prev) => (prev === resource.id ? null : prev))
                            }
                          }}
                        >
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              className="w-full sm:flex-1"
                            >
                              Fichiers ({fileCount})
                              <ChevronDown className="h-4 w-4 ml-2" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="min-w-64">
                            {loadingFilesForId === resource.id && (
                              <DropdownMenuItem disabled>Chargement...</DropdownMenuItem>
                            )}
                            {((resourceDetails[resource.id]?.files || []) as any[])
                              .filter((f) => Boolean(f?.fichier))
                              .map((f, idx) => {
                                const label = f.label || `Fichier ${idx + 1}`
                                return (
                                  <div key={f.id}>
                                    <DropdownMenuLabel className="max-w-60 truncate">{label}</DropdownMenuLabel>
                                    <DropdownMenuItem onSelect={() => openFile(f.fichier)}>
                                      <Eye className="h-4 w-4" />
                                      Ouvrir
                                    </DropdownMenuItem>
                                    {idx < ((resourceDetails[resource.id]?.files || []).length - 1) && <DropdownMenuSeparator />}
                                  </div>
                                )
                              })}
                            {loadingFilesForId !== resource.id &&
                              (resourceDetails[resource.id]?.files || []).filter((f) => Boolean(f?.fichier)).length === 0 && (
                              <DropdownMenuItem disabled>Aucun fichier</DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
          </div>
        )}

        {!isLoading && !error && filteredResources.length > 0 && (
          <div className="flex items-center justify-center gap-3 mt-8">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={clampedCurrentPage <= 1}
            >
              Précédent
            </Button>
            <div className="text-sm text-gray-600">
              Page {clampedCurrentPage} / {totalPages}
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={clampedCurrentPage >= totalPages}
            >
              Suivant
            </Button>
          </div>
        )}

        {!isLoading && !error && filteredResources.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">Aucune ressource trouvée pour ces critères de recherche.</p>
          </div>
        )}

        <Dialog open={Boolean(readingResource)} onOpenChange={() => setReadingResource(null)}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{readingResource?.titre}</DialogTitle>
            </DialogHeader>
            <div className="prose max-w-none whitespace-pre-wrap">
              {readingResource?.contenu}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </section>
  )
}
