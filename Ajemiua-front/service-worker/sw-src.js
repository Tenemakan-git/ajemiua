import { clientsClaim } from "workbox-core"
import { precacheAndRoute } from "workbox-precaching"

clientsClaim()
self.skipWaiting()

self.__AJEMIUA_SW_DEDUPE_V1__ = true

const wbManifest = self.__WB_MANIFEST || []
const seenUrls = new Set()
const dedupedManifest = []

for (const entry of wbManifest) {
  if (!entry || !entry.url) continue
  if (entry.url === "/_next/app-build-manifest.json") continue
  if (seenUrls.has(entry.url)) continue
  seenUrls.add(entry.url)
  dedupedManifest.push(entry)
}

precacheAndRoute(dedupedManifest)

try {
  importScripts("/firebase-config.js")
  importScripts("https://www.gstatic.com/firebasejs/12.10.0/firebase-app-compat.js")
  importScripts("https://www.gstatic.com/firebasejs/12.10.0/firebase-messaging-compat.js")

  const firebaseConfig = self.__FIREBASE_CONFIG__ || {}

  if (self.firebase && self.firebase.apps && self.firebase.apps.length === 0) {
    if (firebaseConfig && firebaseConfig.apiKey) {
      self.firebase.initializeApp(firebaseConfig)
    }
  }

  if (self.firebase && self.firebase.messaging && self.firebase.apps && self.firebase.apps.length > 0) {
    const messaging = self.firebase.messaging()

    messaging.onBackgroundMessage((payload) => {
      const n = payload && payload.notification ? payload.notification : null
      const d = payload && payload.data ? payload.data : null
      const title = (d && d.title) || (n && n.title) || "AJEMIUA"
      const body = (d && d.body) || (n && n.body) || ""
      const url = d && d.url ? d.url : "/"

      self.registration.showNotification(title, {
        body,
        icon: "/icons/icon-192.png",
        data: { url },
      })
    })
  }
} catch (e) {
  // ignore
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close()

  const targetUrl = (event.notification && event.notification.data && event.notification.data.url) || "/"

  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({ type: "window", includeUncontrolled: true })
      for (const client of allClients) {
        if (client && "focus" in client) {
          await client.focus()
          if ("navigate" in client) {
            try {
              await client.navigate(targetUrl)
            } catch {
              // ignore
            }
          }
          return
        }
      }
      if (self.clients.openWindow) {
        await self.clients.openWindow(targetUrl)
      }
    })(),
  )
})
