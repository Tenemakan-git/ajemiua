import type React from "react"
import type { Metadata, Viewport } from "next"
import { Amiri, Newsreader, Plus_Jakarta_Sans } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { Suspense } from "react"
import { AuthProvider } from "@/contexts/AuthContext"
import { Toaster } from "@/components/ui/toaster"
import { PastilleDemo } from "@/components/demo/demo"
import { MODE_DEMO } from "@/lib/api/client"
import { PushProvider } from "@/lib/push/push-provider"
import { PushPermissionPrompt } from "@/lib/push/push-permission-prompt"
import { ServiceWorkerRegistrar } from "@/lib/push/service-worker-registrar"
import { AdhanAudioTrigger } from "@/lib/prayer/adhan-audio-trigger"
import Script from "next/script"
import "./globals.css"

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" })
const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-newsreader",
  adjustFontFallback: false, // Next n'a pas les métriques de cette police
  display: "swap",
})
const amiri = Amiri({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-amiri", display: "swap" })

export const viewport: Viewport = {
  themeColor: "#0B4A31",
}

const enableVercelAnalytics = process.env.VERCEL === "1"

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: "AJEMIUA - Association des Jeunes Étudiants Musulmans de l'IUA",
  description:
    "Association des Jeunes Étudiants Musulmans de l'Institut Universitaire d'Abidjan. Promouvoir l'entraide, l'apprentissage et les activités islamiques et estudiantines.",
  applicationName: "AJEMIUA",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "AJEMIUA",
    statusBarStyle: "default",
  },
  keywords:
    "AJEMIUA, étudiants musulmans, IUA, Institut Universitaire Abidjan, association islamique, jeunes musulmans, Côte d'Ivoire",
  authors: [{ name: "AJEMIUA" }],
  creator: "AJEMIUA",
  publisher: "AJEMIUA",
  robots: "index, follow",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
  },
  openGraph: {
    title: "AJEMIUA - Association des Jeunes Étudiants Musulmans de l'IUA",
    description:
      "Promouvoir l'entraide, l'apprentissage et les activités islamiques et estudiantines au sein de l'IUA.",
    type: "website",
    locale: "fr_FR",
    siteName: "AJEMIUA",
  },
  twitter: {
    card: "summary_large_image",
    title: "AJEMIUA - Association des Jeunes Étudiants Musulmans de l'IUA",
    description:
      "Promouvoir l'entraide, l'apprentissage et les activités islamiques et estudiantines au sein de l'IUA.",
  },
  generator: "Next.js",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="fr">
      <body className={`font-sans ${jakarta.variable} ${newsreader.variable} ${amiri.variable}`}>
        <Script src="/firebase-config.js" strategy="beforeInteractive" />
        <AuthProvider>
          <Suspense fallback={null}>{children}</Suspense>
          {enableVercelAnalytics ? <Analytics /> : null}
          {!MODE_DEMO && <PushPermissionPrompt />}
          <PastilleDemo />
          <ServiceWorkerRegistrar />
          <AdhanAudioTrigger />
          <PushProvider />
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  )
}
