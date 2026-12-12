import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { API_BASE_URL } from "@/configs/config"

type PageProps = {
  params: { id: string }
}

const getMediaUrl = (mediaPath?: string | null): string | null => {
  if (!mediaPath) return null
  if (mediaPath.startsWith("http")) return mediaPath

  let path = mediaPath.trim()
  if (!path.startsWith("/")) {
    path = `/${path}`
  }
  if (!path.startsWith("/media/")) {
    path = `/media${path}`
  }

  return `${API_BASE_URL}${path}`
}

const fetchActualite = async (id: number) => {
  const res = await fetch(`${API_BASE_URL}/api/actualites/${id}/`, {
    next: { revalidate: 60 },
  })

  if (!res.ok) {
    throw new Error("Erreur lors de la récupération de l'actualité")
  }

  return (await res.json()) as {
    id: number
    titre: string
    contenu: string
    media?: string
    date: string
    type: string
  }
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { id } = props.params
  const numericId = Number(id)

  if (!Number.isFinite(numericId)) {
    return {
      title: "Actualité",
    }
  }

  try {
    const act = await fetchActualite(numericId)
    const title = act.titre || "Actualité"
    const description = act.contenu
      ? act.contenu.length > 160
        ? `${act.contenu.substring(0, 160)}...`
        : act.contenu
      : ""
    const image = getMediaUrl(act.media)

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "article",
        images: image ? [{ url: image }] : undefined,
      },
      twitter: {
        card: image ? "summary_large_image" : "summary",
        title,
        description,
        images: image ? [image] : undefined,
      },
    }
  } catch {
    return {
      title: "Actualité",
    }
  }
}

export default async function ActualiteSharePage(props: PageProps) {
  const { id } = props.params
  const numericId = Number(id)

  if (!Number.isFinite(numericId)) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="rounded-lg border bg-white p-4">
          <div className="font-semibold">Actualité introuvable</div>
          <div className="mt-4">
            <Link href="/actualites" className="text-ajemiua-primary hover:underline">
              Retour aux actualités
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const act = await fetchActualite(numericId)
  const image = getMediaUrl(act.media)

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="mb-6">
        <Link href="/actualites" className="text-sm text-ajemiua-primary hover:underline">
          ← Retour aux actualités
        </Link>
      </div>

      <div className="rounded-lg border bg-white overflow-hidden">
        {image ? (
          <div className="relative w-full aspect-[4/3] bg-gray-50">
            <Image src={image} alt={act.titre} fill className="object-cover" sizes="(min-width: 768px) 768px, 100vw" />
          </div>
        ) : null}

        <div className="p-4 sm:p-6">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">{act.type}</div>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900">{act.titre}</h1>
          <div className="mt-2 text-sm text-muted-foreground">
            {new Date(act.date).toLocaleDateString("fr-FR", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </div>

          <div className="mt-6 whitespace-pre-wrap text-sm text-gray-800">{act.contenu}</div>
        </div>
      </div>
    </div>
  )
}
