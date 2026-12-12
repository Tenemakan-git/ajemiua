"use client"

import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { DataService } from "@/lib/api/data"
import type { GalerieMedia } from "@/types"
import { useEffect, useState } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Eye, Loader2, Play, Share2 } from "lucide-react"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"

export default function GaleriePage() {
  const { toast } = useToast()
  const [galerie, setGalerie] = useState<GalerieMedia[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [mediaTypeFilter, setMediaTypeFilter] = useState<"all" | "photo" | "video">("all")
  const [mediaQuery, setMediaQuery] = useState("")
  const [mediaSort, setMediaSort] = useState<"recent" | "old">("recent")

  const [selectedMedia, setSelectedMedia] = useState<GalerieMedia | null>(null)
  const [isMediaOpen, setIsMediaOpen] = useState(false)

  const getMediaShareUrl = (id: number) => {
    return `${window.location.origin}/galerie#media-${id}`
  }

  const copyMediaShareLink = async (item: GalerieMedia) => {
    try {
      await navigator.clipboard.writeText(getMediaShareUrl(item.id))
      toast({ title: "Lien copié", description: "Le lien du média a été copié." })
    } catch {
      toast({ title: "Impossible de copier", description: "Copie dans le presse-papiers impossible.", variant: "destructive" })
    }
  }

  const shareMedia = async (item: GalerieMedia) => {
    const url = getMediaShareUrl(item.id)
    const title = item.titre || "Galerie"
    const text = (item.description || "").trim()

    try {
      if (typeof navigator === "undefined" || !("share" in navigator)) {
        await copyMediaShareLink(item)
        return
      }

      await navigator.share({
        title,
        text: text ? [title, text].filter(Boolean).join("\n\n") : title,
        url,
      })
    } catch {
      // ignore: l'utilisateur peut annuler
    }
  }

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true)
        setError(null)

        const [galerieMedia] = await Promise.all([DataService.getGalerieMedia()])

        setGalerie(galerieMedia)
      } catch (e: any) {
        setError(e?.message || "Erreur lors du chargement de la galerie")
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [])

  const filteredGalerie = galerie
    .filter((item) => {
      const typeOk = mediaTypeFilter === "all" ? true : item.type === mediaTypeFilter
      const q = mediaQuery.trim().toLowerCase()
      const queryOk = q.length === 0 ? true : (item.titre || "").toLowerCase().includes(q)
      return typeOk && queryOk
    })
    .sort((a, b) => {
      const da = a.created_at ? new Date(a.created_at).getTime() : 0
      const db = b.created_at ? new Date(b.created_at).getTime() : 0
      return mediaSort === "recent" ? db - da : da - db
    })

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <section className="py-8 sm:py-12 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
  

            {isLoading ? (
              <div className="flex justify-center items-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-ajemiua-primary" />
              </div>
            ) : error ? (
              <div className="py-10 text-center">
                <p className="text-amber-800">{error}</p>
              </div>
            ) : (
              <div className="space-y-14">
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-6 mb-5 sm:mb-6">
                    <div>
                      <h2 className="text-2xl font-semibold text-gray-900">Moments forts</h2>
                      <p className="text-gray-600 mt-1">Photos et vidéos publiées par l’administration.</p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full">
                      <div className="inline-flex rounded-md border border-gray-200 bg-white p-1 w-full sm:w-fit">
                      <Button
                        type="button"
                        size="sm"
                        variant={mediaTypeFilter === "all" ? "default" : "ghost"}
                        className={mediaTypeFilter === "all" ? "" : "text-gray-700"}
                        onClick={() => setMediaTypeFilter("all")}
                      >
                        Tous
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={mediaTypeFilter === "photo" ? "default" : "ghost"}
                        className={mediaTypeFilter === "photo" ? "" : "text-gray-700"}
                        onClick={() => setMediaTypeFilter("photo")}
                      >
                        Photos
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={mediaTypeFilter === "video" ? "default" : "ghost"}
                        className={mediaTypeFilter === "video" ? "" : "text-gray-700"}
                        onClick={() => setMediaTypeFilter("video")}
                      >
                        Vidéos
                      </Button>
                      </div>

                      <div className="w-full sm:w-52">
                        <Select value={mediaSort} onValueChange={(v) => setMediaSort(v as "recent" | "old")}>
                          <SelectTrigger>
                            <SelectValue placeholder="Tri" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="recent">Plus récents</SelectItem>
                            <SelectItem value="old">Plus anciens</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="sm:ml-auto w-full sm:max-w-sm">
                      <Input
                        value={mediaQuery}
                        onChange={(e) => setMediaQuery(e.target.value)}
                        placeholder="Rechercher par titre..."
                      />
                    </div>
                  </div>

                  {filteredGalerie.length === 0 ? (
                    <div className="rounded-lg border border-gray-200 bg-gray-50 p-6 text-gray-700">
                      Aucun média ne correspond à ce filtre.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-4 lg:gap-5">
                      {filteredGalerie.map((item) => {
                        const dateTimeLabel = item.created_at
                          ? new Date(item.created_at).toLocaleString("fr-FR", {
                              year: "numeric",
                              month: "2-digit",
                              day: "2-digit",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : ""

                        const mediaUrl =
                          item.type === "photo" ? (item.image ? DataService.getMediaUrl(item.image) : null) : item.video
                            ? DataService.getMediaUrl(item.video)
                            : null

                        return (
                          <div
                            key={item.id}
                            id={`media-${item.id}`}
                            className="group overflow-hidden rounded-lg border border-gray-200 bg-white transition-shadow hover:shadow-lg"
                          >
                            <button
                              type="button"
                              className="relative aspect-square bg-gray-50 w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ajemiua-primary focus-visible:ring-offset-2"
                              onClick={() => {
                                setSelectedMedia(item)
                                setIsMediaOpen(true)
                              }}
                              disabled={!mediaUrl}
                            >
                              {item.type === "photo" && item.image ? (
                                <Image
                                  src={DataService.getMediaUrl(item.image)}
                                  alt={item.titre}
                                  fill
                                  className="object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                                  sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                                />
                              ) : item.type === "video" && item.video ? (
                                <video
                                  muted
                                  playsInline
                                  preload="metadata"
                                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                                  src={DataService.getMediaUrl(item.video)}
                                />
                              ) : (
                                <Image
                                  src="/placeholder.svg"
                                  alt={item.titre}
                                  fill
                                  className="object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                                  sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                                />
                              )}

                              <div className="pointer-events-none absolute inset-0">
                                <div className="absolute inset-0 bg-black/25 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                                <div className="absolute inset-x-0 bottom-0 translate-y-8 opacity-0 transition-all duration-300 ease-out group-hover:translate-y-0 group-hover:opacity-100">
                                  <div className="pointer-events-auto w-full bg-black/55 backdrop-blur-sm px-3 pb-3 pt-3">
                                    <div className="flex items-center justify-between gap-3">
                                      <div className="flex items-center gap-2">
                                        <Button
                                          type="button"
                                          size="icon"
                                          variant="secondary"
                                          className="h-10 w-10 rounded-full bg-white/90 hover:bg-white shadow-sm"
                                          onClick={(e) => {
                                            e.preventDefault()
                                            e.stopPropagation()
                                            setSelectedMedia(item)
                                            setIsMediaOpen(true)
                                          }}
                                          aria-label={item.type === "video" ? "Lire" : "Voir"}
                                        >
                                          {item.type === "video" ? <Play className="h-5 w-5 text-gray-900" /> : <Eye className="h-5 w-5 text-gray-900" />}
                                        </Button>

                                        <Button
                                          type="button"
                                          size="icon"
                                          variant="secondary"
                                          className="h-10 w-10 rounded-full bg-white/90 hover:bg-white shadow-sm"
                                          onClick={(e) => {
                                            e.preventDefault()
                                            e.stopPropagation()
                                            void shareMedia(item)
                                          }}
                                          aria-label="Partager"
                                        >
                                          <Share2 className="h-5 w-5 text-gray-900" />
                                        </Button>
                                      </div>

                                      {dateTimeLabel ? (
                                        <div className="text-[11px] font-medium text-white/90 whitespace-nowrap">{dateTimeLabel}</div>
                                      ) : null}
                                    </div>

                                    <div className="mt-2 text-sm font-semibold text-white line-clamp-1">{item.titre}</div>
                                  </div>
                                </div>
                              </div>
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />

      <Dialog
        open={isMediaOpen}
        onOpenChange={(open) => {
          setIsMediaOpen(open)
          if (!open) setSelectedMedia(null)
        }}
      >
        <DialogContent className="w-[calc(100vw-2rem)] sm:w-full sm:max-w-5xl max-h-[90vh] overflow-y-auto p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle>{selectedMedia?.titre ?? "Média"}</DialogTitle>
          </DialogHeader>
          {selectedMedia && (
            <div className="space-y-4">
              {selectedMedia.type === "photo" && selectedMedia.image ? (
                <div className="relative w-full aspect-video sm:aspect-auto sm:h-[70vh] bg-gray-50 rounded overflow-hidden">
                  <Image
                    src={DataService.getMediaUrl(selectedMedia.image)}
                    alt={selectedMedia.titre}
                    fill
                    className="object-contain"
                    sizes="(min-width: 1024px) 896px, 100vw"
                  />
                </div>
              ) : selectedMedia.type === "video" && selectedMedia.video ? (
                <div className="w-full bg-gray-50 rounded overflow-hidden">
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full max-h-[70vh] object-contain bg-black"
                    src={DataService.getMediaUrl(selectedMedia.video)}
                  />
                </div>
              ) : null}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsMediaOpen(false)}>
                  Fermer
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
