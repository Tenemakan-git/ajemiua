/** @type {import('next').NextConfig} */
import withPWA from "next-pwa"

const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

const isDev = process.env.NODE_ENV === "development"
const enablePwaInDev = process.env.PWA_DEV === "1"

export default withPWA({
  dest: "public",
  disable: isDev && !enablePwaInDev,
  swSrc: "service-worker/sw-src.js",
  // Les photos du site (4 Mo) ne sont pas téléchargées d'avance sur le téléphone des visiteurs
  publicExcludes: ["!noprecache/**/*", "!images/*.jpg"],
  manifestTransforms: [
    async (manifestEntries) => {
      const seen = new Set()
      const entries = []

      for (const entry of manifestEntries) {
        if (!entry || !entry.url) continue
        if (seen.has(entry.url)) continue
        seen.add(entry.url)
        entries.push(entry)
      }

      return { manifest: entries, warnings: [] }
    },
  ],
  fallbacks: {
    document: "/offline.html",
  },
})(nextConfig)
