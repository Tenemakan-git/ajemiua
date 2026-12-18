"use client"

import { api } from "@/lib/api"
import { useEffect, useRef, useState } from "react"
import { useToast } from "@/hooks/use-toast"
import { ToastAction } from "@/components/ui/toast"

type PrayerKey = "fajr" | "dhuhr" | "asr" | "maghrib" | "isha"

type PrayerTimes = Record<PrayerKey, string>

const PRAYER_KEYS: PrayerKey[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"]

const AUDIO_URL = "/audio/appel.mpga"

const safeGetLocalStorage = (key: string): string | null => {
  try {
    if (typeof window === "undefined") return null
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

const safeSetLocalStorage = (key: string, value: string) => {
  try {
    if (typeof window === "undefined") return
    window.localStorage.setItem(key, value)
  } catch {
    // ignore
  }
}

const pad2 = (n: number) => String(n).padStart(2, "0")

const formatLocalDateYYYYMMDD = (d: Date) => {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

const formatHHMM = (d: Date) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`

const normalizePrayerTimes = (data: unknown): PrayerTimes | null => {
  if (!data || typeof data !== "object") return null
  const rec = data as Record<string, unknown>

  const next: Partial<PrayerTimes> = {}
  for (const k of PRAYER_KEYS) {
    const v = rec[k]
    if (typeof v !== "string") return null
    const parts = v.split(":")
    if (parts.length !== 2) return null
    const [hh, mm] = parts
    if (hh.length !== 2 || mm.length !== 2) return null
    const h = Number(hh)
    const m = Number(mm)
    if (!Number.isFinite(h) || !Number.isFinite(m)) return null
    if (h < 0 || h > 23 || m < 0 || m > 59) return null
    next[k] = `${pad2(h)}:${pad2(m)}`
  }

  return next as PrayerTimes
}

export function AdhanAudioTrigger() {
  const { toast } = useToast()

  const [prayerTimes, setPrayerTimes] = useState<PrayerTimes | null>(null)
  /** Prières pour lesquelles le bureau a activé l'adhan (null = toutes) */
  const [adhanPrieres, setAdhanPrieres] = useState<string[] | null>(null)
  const [audioEnabled, setAudioEnabled] = useState(false)

  const tickTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const refreshTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const lastMinuteKeyRef = useRef<string | null>(null)
  const isHandlingRef = useRef(false)

  useEffect(() => {
    setAudioEnabled(safeGetLocalStorage("adhan_sound_enabled") === "1")
  }, [])

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        const data: unknown = await api.horaires.actuels()
        const normalized = normalizePrayerTimes(data)
        const choisies = (data as { adhan_prieres?: unknown })?.adhan_prieres
        if (!cancelled) {
          setPrayerTimes(normalized)
          setAdhanPrieres(Array.isArray(choisies) ? choisies.map(String) : null)
        }
      } catch {
        if (!cancelled) setPrayerTimes(null)
      }
    }

    load()

    refreshTimerRef.current = setInterval(load, 30 * 60 * 1000)

    return () => {
      cancelled = true
      if (refreshTimerRef.current) clearInterval(refreshTimerRef.current)
    }
  }, [])

  useEffect(() => {
    const showEnableSoundToastOnce = () => {
      const today = formatLocalDateYYYYMMDD(new Date())
      const promptKey = `adhan_sound_prompt_seen_${today}`
      const seen = safeGetLocalStorage(promptKey)
      if (seen === "1") return

      const t = toast({
        title: "Activer le son",
        description: "Pour entendre l’appel à l’heure de la prière, activez le son dans votre navigateur.",
        action: (
          <ToastAction
            altText="Activer"
            onClick={async () => {
              try {
                const a = new Audio(AUDIO_URL)
                a.volume = 1
                await a.play()
                safeSetLocalStorage("adhan_sound_enabled", "1")
                setAudioEnabled(true)
                safeSetLocalStorage(promptKey, "1")
                toast({
                  title: "Son activé",
                  description: "L’appel sera joué automatiquement à l’heure des prières.",
                })
              } catch {
                safeSetLocalStorage(promptKey, "1")
              } finally {
                t.dismiss()
              }
            }}
          >
            Activer
          </ToastAction>
        ),
      })

      safeSetLocalStorage(promptKey, "1")
    }

    const tryPlayForPrayer = async (prayerKey: PrayerKey, dateKey: string) => {
      const playedKey = `adhan_played_${dateKey}_${prayerKey}`
      if (safeGetLocalStorage(playedKey) === "1") return

      try {
        const audio = new Audio(AUDIO_URL)
        audio.volume = 1
        await audio.play()
        safeSetLocalStorage(playedKey, "1")
      } catch {
        if (!audioEnabled) showEnableSoundToastOnce()
      }
    }

    const onTick = async () => {
      if (!prayerTimes) return
      if (isHandlingRef.current) return

      const now = new Date()
      if (now.getSeconds() !== 0) return

      const dateKey = formatLocalDateYYYYMMDD(now)
      const nowHHMM = formatHHMM(now)

      const minuteKey = `${dateKey}_${nowHHMM}`
      if (lastMinuteKeyRef.current === minuteKey) return
      lastMinuteKeyRef.current = minuteKey

      const match = PRAYER_KEYS.find((k) => prayerTimes[k] === nowHHMM && (!adhanPrieres || adhanPrieres.includes(k)))
      if (!match) return

      isHandlingRef.current = true
      try {
        await tryPlayForPrayer(match, dateKey)
      } finally {
        isHandlingRef.current = false
      }
    }

    tickTimerRef.current = setInterval(() => {
      void onTick()
    }, 1000)

    return () => {
      if (tickTimerRef.current) clearInterval(tickTimerRef.current)
    }
  }, [adhanPrieres, audioEnabled, prayerTimes, toast])

  return null
}
