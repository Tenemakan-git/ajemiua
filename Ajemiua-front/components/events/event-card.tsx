"use client"

import Image from "next/image"
import {
  Calendar,
  MapPin,
  ArrowRight,
  Share2,
  Copy,
  Facebook,
  Twitter,
  Linkedin,
  Send,
  MessageCircle,
} from "lucide-react"

import type { Evenement } from "@/types"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

type EventCardProps = {
  id?: string
  event: Evenement
  dateLabel: string
  imageSrc?: string | null
  imageAlt?: string
  onZoomImage?: (imageUrl: string, imageAlt: string) => void
  onOpenDetails: (evt: Evenement) => void
  onShareEvent: (evt: Evenement) => void
  onCopyShareLink: (evt: Evenement) => void
  getShareUrl: (evtId: number) => string
  getShareText: (evt: Evenement) => string
  openShareUrl: (url: string) => void
  onOpenInscription: (evt: Evenement) => void
  isAuthenticated: boolean
  isAlreadyRegistered: boolean
  className?: string
  sizes?: string
}

export function EventCard({
  id,
  event,
  dateLabel,
  imageSrc,
  imageAlt,
  onZoomImage,
  onOpenDetails,
  onShareEvent,
  onCopyShareLink,
  getShareUrl,
  getShareText,
  openShareUrl,
  onOpenInscription,
  isAuthenticated,
  isAlreadyRegistered,
  className,
  sizes,
}: EventCardProps) {
  const canZoom = Boolean(onZoomImage && imageSrc)

  return (
    <div
      id={id}
      className={
        "rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden flex flex-col h-full " +
        (className ?? "")
      }
    >
      {imageSrc ? (
        <button
          type="button"
          className={
            "relative w-full cursor-zoom-in border-b border-gray-200 bg-gray-50 overflow-hidden aspect-[4/3] " +
            (canZoom ? "" : "cursor-default")
          }
          onClick={() => {
            if (!canZoom || !onZoomImage || !imageSrc) return
            onZoomImage(imageSrc, imageAlt ?? event.titre)
          }}
          disabled={!canZoom}
        >
          <div className="absolute inset-2 rounded-md border border-gray-200 bg-white overflow-hidden">
            <Image
              src={imageSrc}
              alt={imageAlt ?? event.titre}
              fill
              className="object-contain"
              sizes={sizes ?? "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
            />
          </div>
        </button>
      ) : null}

      <div className="px-4 pt-3 flex-1 flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <div className="text-[11px] uppercase tracking-wide text-ajemiua-muted-foreground">{event.type}</div>
          <div className="text-sm font-semibold text-gray-900 line-clamp-2">{event.titre}</div>
        </div>

        <div className="flex flex-col gap-2 text-xs text-gray-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-ajemiua-primary" />
            <span className="capitalize">{dateLabel}</span>
          </div>
          {(event.lieu_nom || event.lieu_adresse) && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-ajemiua-primary" />
              <span>{[event.lieu_nom, event.lieu_adresse].filter(Boolean).join(" • ")}</span>
            </div>
          )}
        </div>

        <p className="text-xs text-gray-600 line-clamp-2">{event.description}</p>

        <div className="flex items-center justify-between gap-2 mt-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="bg-transparent"
            onClick={() => onOpenDetails(event)}
          >
            <span className="flex items-center">
              Détails
              <ArrowRight className="ml-2 h-4 w-4" />
            </span>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" size="sm" className="bg-transparent" aria-label="Partager">
                <Share2 className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onSelect={() => onShareEvent(event)}>
                <Share2 className="h-4 w-4" />
                Partager…
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onCopyShareLink(event)}>
                <Copy className="h-4 w-4" />
                Copier le lien
              </DropdownMenuItem>
              <DropdownMenuSeparator />

              <DropdownMenuItem
                onSelect={() => {
                  openShareUrl(`https://wa.me/?text=${encodeURIComponent(getShareText(event))}`)
                }}
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  const shareUrl = getShareUrl(event.id)
                  openShareUrl(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`)
                }}
              >
                <Facebook className="h-4 w-4" />
                Facebook
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  const shareUrl = getShareUrl(event.id)
                  const text = event.titre || "Événement"
                  const excerpt = (event.description || "").trim()
                  openShareUrl(
                    `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(`${text}${excerpt ? `\n\n${excerpt}` : ""}`)}`,
                  )
                }}
              >
                <Twitter className="h-4 w-4" />
                X (Twitter)
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  const shareUrl = getShareUrl(event.id)
                  const text = event.titre || "Événement"
                  const excerpt = (event.description || "").trim()
                  openShareUrl(
                    `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(`${text}${excerpt ? `\n\n${excerpt}` : ""}`)}`,
                  )
                }}
              >
                <Send className="h-4 w-4" />
                Telegram
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  const shareUrl = getShareUrl(event.id)
                  const title = event.titre || "Événement"
                  openShareUrl(
                    `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}&title=${encodeURIComponent(title)}`,
                  )
                }}
              >
                <Linkedin className="h-4 w-4" />
                LinkedIn
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="mt-3 pb-4">
          <Button
            className={
              isAuthenticated && isAlreadyRegistered
                ? "w-full bg-gray-200 text-gray-500 hover:bg-gray-200"
                : "w-full bg-ajemiua-primary hover:bg-ajemiua-accent text-white"
            }
            onClick={() => onOpenInscription(event)}
            disabled={isAuthenticated && isAlreadyRegistered}
          >
            {isAuthenticated && isAlreadyRegistered ? "Déjà inscrit" : "S’inscrire"}
          </Button>
        </div>
      </div>
    </div>
  )
}
