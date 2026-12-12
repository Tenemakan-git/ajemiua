"use client"

import Image from "next/image"
import { Calendar, ArrowRight, Share2, Copy, MessageCircle, Facebook, Twitter, Send, Linkedin } from "lucide-react"

import type { Actualite } from "@/types"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

type NewsCardProps = {
  id?: string
  actualite: Actualite
  title: string
  porter: string
  date: Date
  imageSrc?: string | null
  imageAlt?: string
  excerpt: string
  excerptClampClassName?: string
  imageAspectClassName?: string
  onOpenDetails: (act: Actualite) => void
  onShare: (act: Actualite) => void
  onCopyShareLink: (act: Actualite) => void
  openShareUrl: (url: string) => void
  className?: string
  sizes?: string
}

export function NewsCard({
  id,
  actualite,
  title,
  porter,
  date,
  imageSrc,
  imageAlt,
  excerpt,
  excerptClampClassName,
  imageAspectClassName,
  onOpenDetails,
  onShare,
  onCopyShareLink,
  openShareUrl,
  className,
  sizes,
}: NewsCardProps) {
  return (
    <Card id={id} className={"overflow-hidden border-gray-200 hover:shadow-md transition-shadow h-full " + (className ?? "")}>
      <div
        className={
          "relative border-b border-gray-200 bg-gray-50 overflow-hidden " +
          (imageAspectClassName ?? "aspect-[4/3]")
        }
      >
        <div className="absolute inset-2 rounded-md border border-gray-200 bg-white overflow-hidden">
          <Image
            src={imageSrc || "/placeholder.svg"}
            alt={imageAlt ?? title}
            fill
            className="object-contain"
            sizes={sizes ?? "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"}
          />
        </div>
      </div>

      <CardHeader className="space-y-2 pt-0 px-4">
        <div className="flex items-center justify-between gap-3">
          <Badge variant="secondary" className="text-[11px] px-2 py-0.5">Actualité {porter}</Badge>
          <div className="flex items-center text-[11px] text-gray-500 whitespace-nowrap">
            <Calendar className="h-4 w-4 mr-1" />
            {date.toLocaleDateString("fr-FR")}
          </div>
        </div>
        <h3 className="text-sm font-semibold text-gray-900 leading-snug line-clamp-2">{title}</h3>
      </CardHeader>

      <CardContent className="pt-0 flex flex-col flex-1 px-4">
        <p
          className={
            "text-xs text-gray-600 mb-3 leading-relaxed " +
            (excerptClampClassName ?? "line-clamp-3")
          }
        >
          {excerpt}
        </p>

        <div className="flex items-center justify-between gap-2 mt-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="bg-transparent"
            onClick={() => onOpenDetails(actualite)}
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
              <DropdownMenuItem onSelect={() => onShare(actualite)}>
                <Share2 className="h-4 w-4" />
                Partager…
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onCopyShareLink(actualite)}>
                <Copy className="h-4 w-4" />
                Copier le lien
              </DropdownMenuItem>
              <DropdownMenuSeparator />

              <DropdownMenuItem
                onSelect={() => {
                  const shareUrl = `${window.location.origin}/actualites/${actualite.id}`
                  const shareText = [actualite.titre, excerpt, shareUrl].filter(Boolean).join("\n\n")
                  openShareUrl(`https://wa.me/?text=${encodeURIComponent(shareText)}`)
                }}
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  const shareUrl = `${window.location.origin}/actualites/${actualite.id}`
                  openShareUrl(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`)
                }}
              >
                <Facebook className="h-4 w-4" />
                Facebook
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  const shareUrl = `${window.location.origin}/actualites/${actualite.id}`
                  const text = actualite.titre || "Actualité"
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
                  const shareUrl = `${window.location.origin}/actualites/${actualite.id}`
                  const text = actualite.titre || "Actualité"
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
                  const shareUrl = `${window.location.origin}/actualites/${actualite.id}`
                  const shareTitle = actualite.titre || "Actualité"
                  openShareUrl(
                    `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}&title=${encodeURIComponent(shareTitle)}`,
                  )
                }}
              >
                <Linkedin className="h-4 w-4" />
                LinkedIn
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  )
}
