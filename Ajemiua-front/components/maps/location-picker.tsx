"use client"

import "leaflet/dist/leaflet.css"

import { useEffect, useMemo, useRef, useState } from "react"
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet"
import L from "leaflet"
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png"
import markerIcon from "leaflet/dist/images/marker-icon.png"
import markerShadow from "leaflet/dist/images/marker-shadow.png"

L.Icon.Default.mergeOptions({
  iconRetinaUrl: (markerIcon2x as unknown as { src?: string }).src || (markerIcon2x as unknown as string),
  iconUrl: (markerIcon as unknown as { src?: string }).src || (markerIcon as unknown as string),
  shadowUrl: (markerShadow as unknown as { src?: string }).src || (markerShadow as unknown as string),
})

type Props = {
  value: { lat: number; lng: number } | null
  onChange: (next: { lat: number; lng: number; label?: string }) => void
  heightClassName?: string
}

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

type NominatimResult = {
  display_name: string
  lat: string
  lon: string
}

function SearchBar({
  onPick,
}: {
  onPick: (lat: number, lng: number, label?: string) => void
}) {
  const map = useMap()
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<NominatimResult[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const abortRef = useRef<AbortController | null>(null)
  const cacheRef = useRef<Map<string, NominatimResult[]>>(new Map())
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const runSearch = async (rawQuery: string) => {
    const q = rawQuery.trim()
    if (!q) {
      setResults([])
      return
    }

    const cacheKey = `ci::${q.toLowerCase()}`
    const cached = cacheRef.current.get(cacheKey)
    if (cached) {
      setResults(cached)
      return
    }

    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller

    try {
      setIsLoading(true)
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        q
      )}&limit=6&accept-language=fr&countrycodes=ci&bounded=1&viewbox=-8.602%2C10.741%2C-2.492%2C4.357`
      const res = await fetch(url, {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
        signal: controller.signal,
      })
      if (!res.ok) {
        setResults([])
        return
      }
      const data = (await res.json()) as NominatimResult[]
      const next = Array.isArray(data) ? data : []
      cacheRef.current.set(cacheKey, next)
      setResults(next)
    } catch (e: any) {
      if (e?.name === "AbortError") return
      setResults([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    const q = query.trim()
    if (!q) {
      setResults([])
      return
    }
    debounceTimerRef.current = setTimeout(() => {
      runSearch(q)
    }, 450)

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  return (
    <div className="absolute top-3 left-3 right-3 z-[1000]">
      <div className="bg-white rounded-md shadow border border-gray-200 overflow-hidden">
        <div className="flex items-center gap-2 p-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                runSearch(query)
              }
            }}
            placeholder="Rechercher un lieu (ex: Mosquée Riviera, Abidjan)"
            className="flex-1 h-9 px-3 text-sm outline-none"
          />
          <button
            type="button"
            onClick={() => runSearch(query)}
            className="h-9 px-3 text-sm rounded-md bg-ajemiua-primary text-white hover:bg-ajemiua-accent transition-colors"
          >
            {isLoading ? "..." : "Rechercher"}
          </button>
        </div>

        {results.length > 0 ? (
          <div className="border-t border-gray-200 max-h-52 overflow-auto">
            {results.map((r, idx) => (
              <button
                key={`${r.lat}-${r.lon}-${idx}`}
                type="button"
                className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50"
                onClick={() => {
                  const lat = Number(r.lat)
                  const lng = Number(r.lon)
                  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return
                  map.setView([lat, lng], 17)
                  onPick(lat, lng, r.display_name)
                  setResults([])
                }}
              >
                {r.display_name}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}

function MapBody({
  value,
  onPick,
  center,
  setCenter,
}: {
  value: { lat: number; lng: number } | null
  onPick: (lat: number, lng: number, label?: string) => void
  center: { lat: number; lng: number }
  setCenter: (next: { lat: number; lng: number }) => void
}) {
  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={15}
      scrollWheelZoom={true}
      className="h-full w-full rounded-md overflow-hidden"
    >
      <SearchBar
        onPick={(lat, lng, label) => {
          onPick(lat, lng, label)
          setCenter({ lat, lng })
        }}
      />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <ClickHandler
        onPick={(lat, lng) => {
          onPick(lat, lng)
          setCenter({ lat, lng })
        }}
      />

      {value ? <Marker position={[value.lat, value.lng]} /> : null}
    </MapContainer>
  )
}

export function LocationPicker({ value, onChange, heightClassName }: Props) {
  const defaultCenter = useMemo(() => {
    return { lat: 5.359952, lng: -4.008256 }
  }, [])

  const [center, setCenter] = useState<{ lat: number; lng: number }>(value || defaultCenter)
  const [isFullscreen, setIsFullscreen] = useState(false)

  useEffect(() => {
    if (value) {
      setCenter(value)
    }
  }, [value])

  return (
    <>
      <div className={(heightClassName || "h-[200px]") + " relative"}>
        <button
          type="button"
          onClick={() => setIsFullscreen(true)}
          className="absolute bottom-3 right-3 z-[1000] h-9 px-3 text-sm rounded-md bg-white/95 hover:bg-white border border-gray-200 shadow"
        >
          Plein écran
        </button>

        <MapBody
          value={value}
          onPick={(lat, lng) => onChange({ lat, lng })}
          center={center}
          setCenter={setCenter}
        />
      </div>

      {isFullscreen ? (
        <div className="fixed inset-0 z-[9999] bg-black/60 p-4 md:p-8">
          <div className="bg-white w-full h-full rounded-lg overflow-hidden shadow-lg relative">
            <div className="absolute top-3 right-3 z-[1000] flex gap-2">
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="h-9 px-3 text-sm rounded-md bg-white hover:bg-gray-50 border border-gray-200 shadow"
              >
                Fermer
              </button>
            </div>

            <div className="h-full w-full">
              <MapBody
                value={value}
                onPick={(lat, lng) => onChange({ lat, lng })}
                center={center}
                setCenter={setCenter}
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
