// Types pour les opérations CRUD
export interface CreateNewsPayload {
  title: string
  excerpt: string
  content: string
  category: "actualite" | "evenement" | "annonce"
  image?: string
}

export interface CreateEventPayload {
  title: string
  description: string
  date: Date
  endDate?: Date
  location: string
  category: "conference" | "cours" | "social" | "culturel"
  registrationRequired: boolean
  maxParticipants?: number
  image?: string
}

export interface CreateResourcePayload {
  title: string
  description: string
  type: "article" | "pdf" | "video" | "audio"
  category: "tajwid" | "fiqh" | "aqida" | "hadith" | "coran" | "general"
  url?: string
  downloadUrl?: string
}

export interface CreateReminderPayload {
  content: string
  author?: string
  source?: string
  type: "verse" | "hadith" | "quote"
}
