"use client"

import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { DataService } from "@/lib/api/data"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/contexts/AuthContext"
import type { Evenement } from "@/types"
import { EventCard } from "@/components/events/event-card"
import {
  MapPin,
  Loader2,
} from "lucide-react"

export default function EvenementsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [evenements, setEvenements] = useState<Evenement[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState("")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [locationQuery, setLocationQuery] = useState("")
  const [sortBy, setSortBy] = useState<"date_desc" | "date_asc" | "popular">("date_desc")

  const [timeTab, setTimeTab] = useState<"upcoming" | "past">("upcoming")

  const [inscritsIds, setInscritsIds] = useState<Set<number>>(new Set())

  const [isImageOpen, setIsImageOpen] = useState(false)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [imageAlt, setImageAlt] = useState<string>("")

  const [isDetailsOpen, setIsDetailsOpen] = useState(false)
  const [selectedDetailsEvent, setSelectedDetailsEvent] = useState<Evenement | null>(null)

  const [selectedEvent, setSelectedEvent] = useState<Evenement | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [nomComplet, setNomComplet] = useState("")
  const [email, setEmail] = useState("")
  const [telephone, setTelephone] = useState("")

  const isAuthenticated = useMemo(() => !!user, [user])

  const availableTypes = useMemo(() => {
    const values = new Set<string>()
    for (const evt of evenements) {
      const t = (evt.type || "").trim()
      if (t) values.add(t)
    }
    return Array.from(values).sort((a, b) => a.localeCompare(b, "fr"))
  }, [evenements])

  const filteredEvenements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const lq = locationQuery.trim().toLowerCase()

    const filtered = evenements.filter((evt) => {
      if (typeFilter !== "all" && (evt.type || "") !== typeFilter) return false

      if (q) {
        const hay = [evt.titre, evt.description, evt.type].filter(Boolean).join(" ").toLowerCase()
        if (!hay.includes(q)) return false
      }

      if (lq) {
        const loc = [evt.lieu_nom, evt.lieu_adresse].filter(Boolean).join(" ").toLowerCase()
        if (!loc.includes(lq)) return false
      }

      return true
    })

    const sorted = [...filtered]
    sorted.sort((a, b) => {
      if (sortBy === "popular") {
        const ca = a.inscriptions_count ?? 0
        const cb = b.inscriptions_count ?? 0
        if (cb !== ca) return cb - ca
      }

      const da = new Date(a.date_debut || a.date).getTime()
      const db = new Date(b.date_debut || b.date).getTime()
      return sortBy === "date_asc" ? da - db : db - da
    })

    return sorted
  }, [evenements, locationQuery, searchQuery, sortBy, typeFilter])

  const upcomingCount = useMemo(() => {
    const now = Date.now()
    return filteredEvenements.filter((evt) => new Date(evt.date_debut || evt.date).getTime() >= now).length
  }, [filteredEvenements])

  const pastCount = useMemo(() => {
    const now = Date.now()
    return filteredEvenements.filter((evt) => new Date(evt.date_debut || evt.date).getTime() < now).length
  }, [filteredEvenements])

  const segmentedEvenements = useMemo(() => {
    const now = Date.now()
    return filteredEvenements.filter((evt) => {
      const t = new Date(evt.date_debut || evt.date).getTime()
      return timeTab === "upcoming" ? t >= now : t < now
    })
  }, [filteredEvenements, timeTab])

  const openShareUrl = (url: string) => {
    window.open(url, "_blank", "noopener,noreferrer")
  }

  const getEventShareUrl = (evtId: number) => {
    return `${window.location.origin}/evenements#evt-${evtId}`
  }

  const getEventShareText = (evt: Evenement) => {
    const excerpt = (evt.description || "").trim()
    return [evt.titre, excerpt, getEventShareUrl(evt.id)].filter(Boolean).join("\n\n")
  }

  const copyEventShareLink = async (evt: Evenement) => {
    try {
      await navigator.clipboard.writeText(getEventShareUrl(evt.id))
      toast({ title: "Lien copié", description: "Le lien de l’événement a été copié dans le presse-papiers." })
    } catch {
      toast({ title: "Impossible de copier", description: "Copie dans le presse-papiers impossible.", variant: "destructive" })
    }
  }

  const handleShareEvent = async (evt: Evenement) => {
    const url = getEventShareUrl(evt.id)
    const title = evt.titre || "Événement"
    const text = (evt.description || "").trim()

    try {
      if (typeof navigator === "undefined" || !("share" in navigator)) {
        await copyEventShareLink(evt)
        return
      }

      const shareData: ShareData = {
        title,
        text: text ? [title, text].filter(Boolean).join("\n\n") : title,
        url,
      }

      const canShareFiles = "canShare" in navigator && typeof (navigator as any).canShare === "function"

      if (evt.media && canShareFiles) {
        try {
          const imageUrl = DataService.getMediaUrl(evt.media)
          const res = await fetch(imageUrl)
          const blob = await res.blob()
          const file = new File([blob], "evenement.jpg", { type: blob.type || "image/jpeg" })
          const fileData: ShareData = { ...shareData, files: [file] }
          if ((navigator as any).canShare(fileData)) {
            await navigator.share(fileData)
            return
          }
        } catch {
          // ignore: fallback sans fichier
        }
      }

      await navigator.share(shareData)
    } catch {
      // ignore: l'utilisateur peut annuler
    }
  }

  useEffect(() => {
    const fetchMine = async () => {
      if (!user) return
      try {
        const mine = await DataService.getMyInscriptionsEvenement()
        setInscritsIds(new Set(mine.map((i) => i.evenement)))
      } catch {
        // ignore: la liste d'événements reste accessible même si l'état 'déjà inscrit' échoue
      }
    }

    fetchMine()
  }, [user])

  useEffect(() => {
    const fetchEvenements = async () => {
      try {
        setIsLoading(true)
        setError(null)
        const data = await DataService.getEvenements()
        const sorted = [...data].sort((a, b) => {
          const da = new Date(a.date_debut || a.date)
          const db = new Date(b.date_debut || b.date)
          return db.getTime() - da.getTime()
        })
        setEvenements(sorted)
      } catch (e: any) {
        setError(e?.message || "Erreur lors du chargement des événements")
      } finally {
        setIsLoading(false)
      }
    }

    fetchEvenements()
  }, [])

  const openInscription = (evt: Evenement) => {
    if (isAuthenticated && inscritsIds.has(evt.id)) {
      return
    }
    setSelectedEvent(evt)
    setIsDialogOpen(true)
    setNomComplet("")
    setEmail("")
    setTelephone("")
  }

  const submitInscription = async () => {
    if (!selectedEvent) return
    try {
      setIsSubmitting(true)

      if (!isAuthenticated) {
        if (!nomComplet.trim() || !email.trim()) {
          toast({
            title: "Champs requis",
            description: "Veuillez renseigner votre nom complet et votre email.",
            variant: "destructive",
          })
          return
        }
      }

      await DataService.createInscriptionEvenement({
        evenement: selectedEvent.id,
        nom_complet: isAuthenticated ? undefined : nomComplet.trim(),
        email: isAuthenticated ? undefined : email.trim(),
        telephone: isAuthenticated ? undefined : (telephone.trim() || undefined),
      })

      if (isAuthenticated) {
        setInscritsIds((prev) => {
          const next = new Set(prev)
          next.add(selectedEvent.id)
          return next
        })
      }

      toast({
        title: "Inscription confirmée",
        description: "Votre inscription a bien été enregistrée.",
      })
      setIsDialogOpen(false)
      setSelectedEvent(null)
    } catch (e: any) {
      toast({
        title: "Erreur",
        description: e?.message || "Erreur lors de l'inscription",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <section className="py-10 sm:py-12 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Événements</h1>
              <p className="text-sm sm:text-base text-gray-600">
                Découvre nos prochains événements et inscris-toi en quelques secondes.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="space-y-2">
                <Label htmlFor="evt_search">Rechercher</Label>
                <Input
                  id="evt_search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Titre, description, type…"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="evt_type">Type</Label>
                <select
                  id="evt_type"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <option value="all">Tous</option>
                  {availableTypes.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="evt_location">Lieu</Label>
                <Input
                  id="evt_location"
                  value={locationQuery}
                  onChange={(e) => setLocationQuery(e.target.value)}
                  placeholder="Campus, salle, adresse…"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="evt_sort">Trier</Label>
                <select
                  id="evt_sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <option value="date_desc">Date (récent → ancien)</option>
                  <option value="date_asc">Date (ancien → récent)</option>
                  <option value="popular">Popularité</option>
                </select>
              </div>
            </div>

            <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="inline-flex rounded-md border border-gray-200 bg-white p-1 w-fit">
                <Button
                  type="button"
                  size="sm"
                  variant={timeTab === "upcoming" ? "default" : "ghost"}
                  className={timeTab === "upcoming" ? "" : "text-gray-700"}
                  onClick={() => setTimeTab("upcoming")}
                >
                  À venir ({upcomingCount})
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={timeTab === "past" ? "default" : "ghost"}
                  className={timeTab === "past" ? "" : "text-gray-700"}
                  onClick={() => setTimeTab("past")}
                >
                  Passés ({pastCount})
                </Button>
              </div>

              {segmentedEvenements.length > 0 && (
                <div className="text-sm text-gray-600 sm:ml-auto">
                  {segmentedEvenements.length} résultat{segmentedEvenements.length > 1 ? "s" : ""}
                </div>
              )}
            </div>

            <div className="mt-8">
              {isLoading ? (
                <div className="flex justify-center items-center p-10">
                  <Loader2 className="h-8 w-8 animate-spin text-ajemiua-primary" />
                </div>
              ) : error ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-amber-800">
                  {error}
                </div>
              ) : filteredEvenements.length === 0 ? (
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-6 text-gray-700">
                  Aucun événement ne correspond à tes filtres.
                </div>
              ) : segmentedEvenements.length === 0 ? (
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-6 text-gray-700">
                  {timeTab === "upcoming" ? "Aucun événement à venir pour le moment." : "Aucun événement passé pour le moment."}
                </div>
              ) : (
                <>
                  <div className="sm:hidden -mx-4 px-4 overflow-x-auto">
                    <div className="flex flex-nowrap gap-4 pb-2 snap-x snap-mandatory">
                      {segmentedEvenements.map((evt) => {
                        const dt = new Date(evt.date_debut || evt.date)
                        const dateLabel = dt.toLocaleString("fr-FR", {
                          weekday: "long",
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })

                        return (
                          <EventCard
                            key={evt.id}
                            id={`evt-${evt.id}`}
                            event={evt}
                            dateLabel={dateLabel}
                            imageSrc={evt.media ? DataService.getMediaUrl(evt.media) : null}
                            imageAlt={evt.titre}
                            onZoomImage={(url, alt) => {
                              setImageUrl(url)
                              setImageAlt(alt)
                              setIsImageOpen(true)
                            }}
                            onOpenDetails={(e) => {
                              setSelectedDetailsEvent(e)
                              setIsDetailsOpen(true)
                            }}
                            onShareEvent={handleShareEvent}
                            onCopyShareLink={copyEventShareLink}
                            getShareUrl={getEventShareUrl}
                            getShareText={getEventShareText}
                            openShareUrl={openShareUrl}
                            onOpenInscription={openInscription}
                            isAuthenticated={isAuthenticated}
                            isAlreadyRegistered={isAuthenticated && inscritsIds.has(evt.id)}
                            className="min-w-[240px] max-w-[240px] snap-start"
                            sizes="240px"
                          />
                        )
                      })}
                    </div>
                  </div>

                  <div className="hidden sm:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                    {segmentedEvenements.map((evt) => {
                      const dt = new Date(evt.date_debut || evt.date)
                      const dateLabel = dt.toLocaleString("fr-FR", {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })

                      return (
                        <EventCard
                          key={evt.id}
                          id={`evt-${evt.id}`}
                          event={evt}
                          dateLabel={dateLabel}
                          imageSrc={evt.media ? DataService.getMediaUrl(evt.media) : null}
                          imageAlt={evt.titre}
                          onZoomImage={(url, alt) => {
                            setImageUrl(url)
                            setImageAlt(alt)
                            setIsImageOpen(true)
                          }}
                          onOpenDetails={(e) => {
                            setSelectedDetailsEvent(e)
                            setIsDetailsOpen(true)
                          }}
                          onShareEvent={handleShareEvent}
                          onCopyShareLink={copyEventShareLink}
                          getShareUrl={getEventShareUrl}
                          getShareText={getEventShareText}
                          openShareUrl={openShareUrl}
                          onOpenInscription={openInscription}
                          isAuthenticated={isAuthenticated}
                          isAlreadyRegistered={isAuthenticated && inscritsIds.has(evt.id)}
                        />
                      )
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      </main>
      <Footer />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedEvent ? `S’inscrire — ${selectedEvent.titre}` : "S’inscrire"}
            </DialogTitle>
          </DialogHeader>

          {!isAuthenticated && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="nom_complet">Nom complet *</Label>
                <Input
                  id="nom_complet"
                  value={nomComplet}
                  onChange={(e) => setNomComplet(e.target.value)}
                  placeholder="Ex: Jean Dupont"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jean@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="telephone">Téléphone</Label>
                <Input
                  id="telephone"
                  value={telephone}
                  onChange={(e) => setTelephone(e.target.value)}
                  placeholder="+225..."
                />
              </div>
            </div>
          )}

          {isAuthenticated && (
            <div className="text-sm text-gray-600">
              Tu es connecté: on va associer l’inscription à ton compte.
            </div>
          )}

          <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="w-full sm:w-auto">
              Annuler
            </Button>
            <Button
              type="button"
              onClick={submitInscription}
              disabled={isSubmitting || !selectedEvent}
              className="bg-ajemiua-primary hover:bg-ajemiua-accent w-full sm:w-auto"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Envoi...
                </>
              ) : (
                "Confirmer"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isImageOpen}
        onOpenChange={(open) => {
          setIsImageOpen(open)
          if (!open) {
            setImageUrl(null)
            setImageAlt("")
          }
        }}
      >
        <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-6xl border-0 bg-transparent p-0 shadow-none">
          {imageUrl ? (
            <div className="relative w-full h-[70vh] sm:h-[80vh] bg-white">
              <Image src={imageUrl} alt={imageAlt} fill className="object-contain" />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={isDetailsOpen}
        onOpenChange={(open) => {
          setIsDetailsOpen(open)
          if (!open) setSelectedDetailsEvent(null)
        }}
      >
        <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Événement</DialogTitle>
          </DialogHeader>
          {selectedDetailsEvent && (
            <div className="space-y-4">
              <div className="space-y-1">
                <div className="text-lg font-semibold text-gray-900">{selectedDetailsEvent.titre}</div>
                <div className="text-sm text-gray-600">
                  <span className="font-medium">Type:</span>
                  <span> </span>
                  <span className="capitalize">{selectedDetailsEvent.type}</span>
                  <span> · </span>
                  <span>
                    {new Date(selectedDetailsEvent.date_debut || selectedDetailsEvent.date).toLocaleString("fr-FR")}
                  </span>
                </div>
              </div>

              {selectedDetailsEvent.media && (
                <div className="relative w-full aspect-[4/3] bg-gray-50 rounded overflow-hidden">
                  <Image
                    src={DataService.getMediaUrl(selectedDetailsEvent.media)}
                    alt={selectedDetailsEvent.titre}
                    fill
                    className="object-contain"
                    sizes="(min-width: 768px) 672px, 100vw"
                  />
                </div>
              )}

              {(selectedDetailsEvent.lieu_nom || selectedDetailsEvent.lieu_adresse) && (
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <MapPin className="h-4 w-4 text-ajemiua-primary" />
                  <span>
                    {[selectedDetailsEvent.lieu_nom, selectedDetailsEvent.lieu_adresse]
                      .filter(Boolean)
                      .join(" • ")}
                  </span>
                </div>
              )}

              <div className="whitespace-pre-wrap text-sm text-gray-800">{selectedDetailsEvent.description}</div>

              {selectedDetailsEvent.type_resource === "lien" && selectedDetailsEvent.lien_resource && (
                <div className="space-y-1">
                  <div className="text-sm font-medium text-gray-900">Ressource</div>
                  <a
                    href={selectedDetailsEvent.lien_resource}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-ajemiua-primary hover:underline break-all"
                  >
                    {selectedDetailsEvent.lien_resource}
                  </a>
                </div>
              )}

              {selectedDetailsEvent.type_resource === "pdf" && (
                <div className="space-y-2">
                  <div className="text-sm font-medium text-gray-900">Ressource</div>
                  {Array.isArray((selectedDetailsEvent as any).pdfs) && (selectedDetailsEvent as any).pdfs.length > 0 ? (
                    <div className="flex flex-col gap-2">
                      {(selectedDetailsEvent as any).pdfs.map((p: any, idx: number) => (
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
                  ) : (selectedDetailsEvent as any).fichier_resource_url || selectedDetailsEvent.fichier_resource ? (
                    <a
                      href={DataService.getMediaUrl((selectedDetailsEvent as any).fichier_resource_url || selectedDetailsEvent.fichier_resource)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center rounded-md text-sm font-medium bg-ajemiua-primary text-ajemiua-primary-foreground hover:bg-ajemiua-accent h-9 px-4 py-2"
                    >
                      Télécharger le PDF
                    </a>
                  ) : null}
                </div>
              )}

              <DialogFooter className="flex-col sm:flex-row sm:justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsDetailsOpen(false)} className="w-full sm:w-auto">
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
