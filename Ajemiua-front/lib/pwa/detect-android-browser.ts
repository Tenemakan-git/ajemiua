export type AndroidBrowser = "firefox" | "edge" | "opera" | "samsung" | "chrome" | "unknown"

export function detectAndroidBrowser(): AndroidBrowser {
  if (typeof navigator === "undefined") return "unknown"

  const ua = navigator.userAgent.toLowerCase()
  if (!ua.includes("android")) return "unknown"

  if (ua.includes("firefox/")) return "firefox"
  if (ua.includes("edga/")) return "edge"
  if (ua.includes("opr/") || ua.includes("opera")) return "opera"
  if (ua.includes("samsungbrowser")) return "samsung"

  return "chrome"
}
