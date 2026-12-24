"use client"

import { api, urlMedia } from "@/lib/api"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import type { Actualite } from "@/types"
import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { NewsCard } from "@/components/news/news-card"
import { useToast } from "@/hooks/use-toast"

export default function ActualitesPage() {
  const { toast } = useToast()
  const [actualites, setActualites] = useState<Actualite[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedActualite, setSelectedActualite] = useState<Actualite | null>(null)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)

  useEffect(() => {
    const fetchActualites = async () => {
      try {
        setIsLoading(true)
        const data = await api.actualites.listerPublic()
        const activeOnly = data.filter((a: any) => !a.archived)
        const sorted = activeOnly.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        setActualites(sorted)
      } catch (err: any) {
        setError(err.message || "Erreur lors du chargement des actualités")
      } finally {
        setIsLoading(false)
      }
    }

    fetchActualites()
  }, [])

  const items = useMemo(() => {
    return actualites.map((act) => ({
      act,
      id: act.id.toString(),
      title: act.titre,
      excerpt: act.contenu.length > 160 ? act.contenu.substring(0, 160) + "..." : act.contenu,
      image: urlMedia(act.media),
      date: new Date(act.date),
      porter: act.type,
    }))
  }, [actualites])

  const handleOpenDetails = (act: Actualite) => {
    setSelectedActualite(act)
    setIsDetailsOpen(true)
  }

  const handleShare = async (act: Actualite) => {
    if (typeof window === "undefined") return
    const nav: any = typeof navigator !== "undefined" ? navigator : undefined

    const url = `${window.location.origin}/actualites/${act.id}`
    const title = act.titre || "Actualité"
    const excerpt = act.contenu ? (act.contenu.length > 160 ? `${act.contenu.substring(0, 160)}...` : act.contenu) : ""
    const text = [title, excerpt, url].filter(Boolean).join("\n\n")

    try {
      if (nav && "share" in nav) {
        const mediaUrl = act.media ? urlMedia(act.media) : null

        if (mediaUrl && "canShare" in nav) {
          try {
            const res = await fetch(mediaUrl)
            const blob = await res.blob()
            const file = new File([blob], "actualite", { type: blob.type || "image/*" })
            const shareData = { title, text, url, files: [file] }
            if (nav.canShare?.(shareData)) {
              await nav.share(shareData)
              return
            }
          } catch {
            // ignore, fallback sans fichier
          }
        }

        await nav.share({ title, text, url })
        return
      }

      if (nav?.clipboard?.writeText) {
        await nav.clipboard.writeText(url)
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
    const nav: any = typeof navigator !== "undefined" ? navigator : undefined
    const url = `${window.location.origin}/actualites/${act.id}`
    try {
      if (nav?.clipboard?.writeText) {
        await nav.clipboard.writeText(url)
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

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <section className="py-12 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-gray-900">Actualités</h1>
              <p className="text-gray-600 mt-2">Retrouvez les annonces et informations importantes de l'association.</p>
            </div>

            {isLoading ? (
              <div className="flex justify-center items-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-ajemiua-primary" />
              </div>
            ) : error ? (
              <div className="py-10 text-center">
                <p className="text-amber-800">{error}</p>
              </div>
            ) : items.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-gray-600">Aucune actualité disponible pour le moment.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {items.map((news) => (
                  <NewsCard
                    key={news.id}
                    id={`act-${news.id}`}
                    actualite={news.act}
                    title={news.title}
                    porter={news.porter}
                    date={news.date}
                    imageSrc={news.image}
                    excerpt={news.excerpt}
                    excerptClampClassName="line-clamp-4"
                    onOpenDetails={handleOpenDetails}
                    onShare={handleShare}
                    onCopyShareLink={copyShareLink}
                    openShareUrl={openShareUrl}
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  />
                ))}
              </div>
            )}

            <Dialog
              open={isDetailsOpen}
              onOpenChange={(open) => {
                setIsDetailsOpen(open)
                if (!open) setSelectedActualite(null)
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
                          src={urlMedia(selectedActualite.media)}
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
                                href={urlMedia(p.fichier_url || p.fichier)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-ajemiua-primary text-ajemiua-primary-foreground hover:bg-ajemiua-accent h-9 px-4 py-2"
                              >
                                Télécharger le PDF {idx + 1}
                              </a>
                            ))}
                          </div>
                        ) : (selectedActualite as any).fichier_resource_url || selectedActualite.fichier_resource ? (
                          <a
                            href={urlMedia((selectedActualite as any).fichier_resource_url || selectedActualite.fichier_resource)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-ajemiua-primary text-ajemiua-primary-foreground hover:bg-ajemiua-accent h-9 px-4 py-2"
                          >
                            Télécharger le PDF
                          </a>
                        ) : null}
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
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
