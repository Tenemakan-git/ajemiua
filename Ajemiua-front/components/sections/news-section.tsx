"use client"

import { useMemo, useState, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { ArrowRight, Loader2 } from "lucide-react"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DataService } from "@/lib/api/data"
import type { Actualite } from "@/types"
import { FadeIn } from "@/components/animations/fade-in"
import { NewsCard } from "@/components/news/news-card"
import { useToast } from "@/hooks/use-toast"

export function NewsSection() {
  const { toast } = useToast()
  const [actualites, setActualites] = useState<Actualite[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedActualite, setSelectedActualite] = useState<Actualite | null>(null)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)
  const [newsTab, setNewsTab] = useState<"active" | "archived">("active")

  useEffect(() => {
    const fetchActualites = async () => {
      try {
        setIsLoading(true)
        const data = await DataService.getActualites()
        const sorted = (data || []).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        setActualites(sorted)
      } catch (err: any) {
        setError(err.message || "Erreur lors du chargement des actualités")
        console.error("Erreur:", err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchActualites()
  }, [])

  const activeActualites = useMemo(() => actualites.filter((a: any) => !a.archived), [actualites])
  const archivedActualites = useMemo(() => actualites.filter((a: any) => !!a.archived), [actualites])
  const activeCount = activeActualites.length
  const archivedCount = archivedActualites.length

  const displayActualites = useMemo(() => {
    const list = newsTab === "active" ? activeActualites : archivedActualites
    return list.slice(0, 6)
  }, [activeActualites, archivedActualites, newsTab])

  // Convertir Actualite en News pour l'affichage
  const newsItems = displayActualites.map((act) => ({
    act,
    id: act.id.toString(),
    title: act.titre,
    excerpt: act.contenu.length > 100 ? act.contenu.substring(0, 100) + "..." : act.contenu,
    content: act.contenu,
    image: DataService.getMediaUrl(act.media),
    date: new Date(act.date),
    porter: act.type,
  }))

  const handleOpenDetails = (act: Actualite) => {
    setSelectedActualite(act)
    setIsDetailsOpen(true)
  }

  const handleShare = async (act: Actualite) => {
    if (typeof window === "undefined") return

    const url = `${window.location.origin}/actualites/${act.id}`
    const title = act.titre || "Actualité"
    const excerpt = act.contenu ? (act.contenu.length > 160 ? `${act.contenu.substring(0, 160)}...` : act.contenu) : ""
    const text = [title, excerpt, url].filter(Boolean).join("\n\n")

    try {
      if (typeof navigator !== "undefined" && "share" in navigator) {
        const mediaUrl = act.media ? DataService.getMediaUrl(act.media) : null

        if (mediaUrl && "canShare" in navigator) {
          try {
            const res = await fetch(mediaUrl)
            const blob = await res.blob()
            const file = new File([blob], "actualite", { type: blob.type || "image/*" })
            const shareData = { title, text, url, files: [file] }
            if ((navigator as any).canShare?.(shareData)) {
              await (navigator as any).share(shareData)
              return
            }
          } catch {
            // ignore, fallback sans fichier
          }
        }

        await (navigator as any).share({ title, text, url })
        return
      }

      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(url)
      } else {
        const textarea = document.createElement("textarea")
        textarea.value = url
        textarea.style.position = "fixed"
        textarea.style.left = "-9999px"
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand("copy")
        document.body.removeChild(textarea)
      }

      toast({
        title: "Lien copié",
        description: "Le lien de l’actualité a été copié dans le presse-papier.",
      })
    } catch {
      toast({
        title: "Partage impossible",
        description: "Impossible de partager cette actualité.",
        variant: "destructive",
      })
    }
  }

  const copyShareLink = async (act: Actualite) => {
    if (typeof window === "undefined") return
    const url = `${window.location.origin}/actualites/${act.id}`
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(url)
      } else {
        const textarea = document.createElement("textarea")
        textarea.value = url
        textarea.style.position = "fixed"
        textarea.style.left = "-9999px"
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand("copy")
        document.body.removeChild(textarea)
      }
      toast({
        title: "Lien copié",
        description: "Le lien de l’actualité a été copié dans le presse-papier.",
      })
    } catch {
      toast({
        title: "Copie impossible",
        description: "Impossible de copier le lien.",
        variant: "destructive",
      })
    }
  }

  const openShareUrl = (url: string) => {
    if (typeof window === "undefined") return
    window.open(url, "_blank", "noopener,noreferrer")
  }

  if (isLoading) {
    return (
      <section className="py-12 sm:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3 sm:mb-4">Actualités & Annonces</h2>
            <p className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto">
              Restez informés de nos dernières activités, événements et annonces importantes.
            </p>
          </div>
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-ajemiua-primary" />
          </div>
        </div>
      </section>
    )
  }

  if (error) {
  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3 sm:mb-4">Actualités & Annonces</h2>
          <p className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto">
            Restez informés de nos dernières activités, événements et annonces importantes.
          </p>
        </div>
          <div className="text-center py-12">
            <p className="text-amber-800">{error}</p>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3 sm:mb-4">Actualités & Annonces</h2>
            <p className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto">
              Restez informés de nos dernières activités, événements et annonces importantes.
            </p>
          </div>
        </FadeIn>

        <FadeIn>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6">
            <div className="inline-flex rounded-md border border-gray-200 bg-white p-1 w-fit">
              <Button
                type="button"
                size="sm"
                variant={newsTab === "active" ? "default" : "ghost"}
                className={newsTab === "active" ? "" : "text-gray-700"}
                onClick={() => setNewsTab("active")}
              >
                En cours ({activeCount})
              </Button>
              <Button
                type="button"
                size="sm"
                variant={newsTab === "archived" ? "default" : "ghost"}
                className={newsTab === "archived" ? "" : "text-gray-700"}
                onClick={() => setNewsTab("archived")}
              >
                Archivées ({archivedCount})
              </Button>
            </div>

            <div className="text-sm text-gray-600 sm:ml-auto">
              {newsItems.length} affichée{newsItems.length > 1 ? "s" : ""}
            </div>
          </div>
        </FadeIn>

        {activeCount + archivedCount === 0 ? (
          <FadeIn>
            <div className="text-center py-12">
              <p className="text-gray-600">Aucune actualité disponible pour le moment.</p>
            </div>
          </FadeIn>
        ) : newsItems.length === 0 ? (
          <FadeIn>
            <div className="text-center py-12">
              <p className="text-gray-600">
                {newsTab === "active" ? "Aucune actualité en cours." : "Aucune actualité archivée."}
              </p>
            </div>
          </FadeIn>
        ) : (
          <>
            <div className="sm:hidden -mx-4 px-4 overflow-x-auto">
              <div className="flex flex-nowrap gap-4 pb-2 snap-x snap-mandatory">
                {newsItems.map((news) => (
                  <NewsCard
                    key={news.id}
                    id={`act-${news.id}`}
                    actualite={news.act}
                    title={news.title}
                    porter={news.porter}
                    date={news.date}
                    imageSrc={news.image}
                    excerpt={news.excerpt}
                    onOpenDetails={handleOpenDetails}
                    onShare={handleShare}
                    onCopyShareLink={copyShareLink}
                    openShareUrl={openShareUrl}
                    className="min-w-[280px] max-w-[280px] snap-start"
                    sizes="280px"
                  />
                ))}
              </div>
            </div>

            <div className="hidden sm:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
              {newsItems.map((news) => (
                <NewsCard
                  key={news.id}
                  id={`act-${news.id}`}
                  actualite={news.act}
                  title={news.title}
                  porter={news.porter}
                  date={news.date}
                  imageSrc={news.image}
                  excerpt={news.excerpt}
                  onOpenDetails={handleOpenDetails}
                  onShare={handleShare}
                  onCopyShareLink={copyShareLink}
                  openShareUrl={openShareUrl}
                />
              ))}
            </div>

            <div className="text-center">
              <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
                <Link href="/actualites">
                  Voir toutes les actualités
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>

            <Dialog
              open={isDetailsOpen}
              onOpenChange={(open) => {
                setIsDetailsOpen(open)
                if (!open) {
                  setSelectedActualite(null)
                }
              }}
            >
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Actualité</DialogTitle>
                </DialogHeader>
                {selectedActualite && (
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <div className="text-lg font-semibold text-gray-900">{selectedActualite.titre}</div>
                      <div className="text-sm text-gray-600">
                        <span className="font-medium">Actualité:</span>
                        <span> </span>
                        <span className="capitalize">{selectedActualite.type}</span>
                        <span> · </span>
                        <span>{new Date(selectedActualite.date).toLocaleDateString("fr-FR")}</span>
                      </div>
                    </div>

                    {selectedActualite.media && (
                      <div className="relative w-full aspect-[4/3] bg-gray-50 rounded overflow-hidden">
                        <Image
                          src={DataService.getMediaUrl(selectedActualite.media)}
                          alt={selectedActualite.titre}
                          fill
                          className="object-contain"
                          sizes="(min-width: 768px) 672px, 100vw"
                        />
                      </div>
                    )}

                    <div className="whitespace-pre-wrap text-sm text-gray-800">{selectedActualite.contenu}</div>

                    {selectedActualite.type_resource === "lien" && selectedActualite.lien_resource && (
                      <div className="space-y-1">
                        <div className="text-sm font-medium text-gray-900">Ressource</div>
                        <a
                          href={selectedActualite.lien_resource}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm text-ajemiua-primary hover:underline break-all"
                        >
                          {selectedActualite.lien_resource}
                        </a>
                      </div>
                    )}

                    {selectedActualite.type_resource === "pdf" && (
                      <div className="space-y-2">
                        <div className="text-sm font-medium text-gray-900">Ressource</div>
                        {Array.isArray((selectedActualite as any).pdfs) && (selectedActualite as any).pdfs.length > 0 ? (
                          <div className="flex flex-col gap-2">
                            {(selectedActualite as any).pdfs.map((p: any, idx: number) => (
                              <a
                                key={p.id ?? idx}
                                href={DataService.getMediaUrl(p.fichier_url || p.fichier)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-ajemiua-primary text-ajemiua-primary-foreground hover:bg-ajemiua-accent h-9 px-4 py-2"
                              >
                                Télécharger le PDF {idx + 1}
                              </a>
                            ))}
                          </div>
                        ) : (
                          (selectedActualite as any).fichier_resource_url || selectedActualite.fichier_resource ? (
                            <a
                              href={DataService.getMediaUrl((selectedActualite as any).fichier_resource_url || selectedActualite.fichier_resource)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-ajemiua-primary text-ajemiua-primary-foreground hover:bg-ajemiua-accent h-9 px-4 py-2"
                            >
                              Télécharger le PDF
                            </a>
                          ) : null
                        )}
                      </div>
                    )}

                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setIsDetailsOpen(false)}>
                        Fermer
                      </Button>
                    </DialogFooter>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </>
        )}
      </div>
    </section>
  )
}
