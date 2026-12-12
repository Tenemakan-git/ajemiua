"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Clock, MapPin } from "lucide-react"
import { DataService } from "@/lib/api/data"

interface PrayerTimes {
  fajr: string
  dhuhr: string
  asr: string
  maghrib: string
  isha: string
}

export function PrayerTimesSection() {
  const [hasMounted, setHasMounted] = useState(false)
  const [currentTime, setCurrentTime] = useState<Date | null>(null)
  const [prayerTimes, setPrayerTimes] = useState<PrayerTimes>({
    fajr: "--:--",
    dhuhr: "--:--",
    asr: "--:--",
    maghrib: "--:--",
    isha: "--:--",
  })
  const [locationLabel, setLocationLabel] = useState("Abidjan, Côte d'Ivoire")
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    setHasMounted(true)
    setCurrentTime(new Date())
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true)
        const data = await DataService.getPrayerTimesCurrent()
        if (data && typeof data === "object") {
          const nextTimes: PrayerTimes = {
            fajr: data.fajr || "--:--",
            dhuhr: data.dhuhr || "--:--",
            asr: data.asr || "--:--",
            maghrib: data.maghrib || "--:--",
            isha: data.isha || "--:--",
          }
          setPrayerTimes(nextTimes)
          const city = data.city ? String(data.city) : "Abidjan"
          const country = data.country ? String(data.country) : "Côte d'Ivoire"
          setLocationLabel(`${city}, ${country}`)
        }
      } catch {
        // On conserve les valeurs par défaut "--:--"
      } finally {
        setIsLoading(false)
      }
    }

    load()
  }, [])

  const prayers = [
    { name: "Fajr", time: prayerTimes.fajr, arabic: "الفجر" },
    { name: "Dhuhr", time: prayerTimes.dhuhr, arabic: "الظهر" },
    { name: "Asr", time: prayerTimes.asr, arabic: "العصر" },
    { name: "Maghrib", time: prayerTimes.maghrib, arabic: "المغرب" },
    { name: "Isha", time: prayerTimes.isha, arabic: "العشاء" },
  ]

  const getCurrentPrayer = () => {
    if (!hasMounted || !currentTime) return -1
    const now = currentTime.getHours() * 60 + currentTime.getMinutes()
    const times = prayers.map((p) => {
      const parts = p.time.split(":")
      if (parts.length !== 2) return Number.NaN
      const [hours, minutes] = parts.map(Number)
      return hours * 60 + minutes
    })

    if (times.some((t) => Number.isNaN(t))) return -1

    for (let i = 0; i < times.length; i++) {
      if (now < times[i]) {
        return i === 0 ? prayers.length - 1 : i - 1
      }
    }
    return prayers.length - 1
  }

  const currentPrayerIndex = getCurrentPrayer()

  return (
    <section className="py-12 sm:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3 sm:mb-4">Horaires des Prières</h2>
          <div className="flex items-center justify-center space-x-2 text-ajemiua-muted-foreground">
            <MapPin className="h-5 w-5" />
            <span>{locationLabel}</span>
          </div>
        </div>

        <div className="max-w-4xl mx-auto">
          {/* Heure actuelle */}
          <Card className="mb-8 bg-ajemiua-primary text-ajemiua-primary-foreground shadow-lg border-0 overflow-hidden">
            <CardContent className="p-4 sm:p-7">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-full bg-white/15 ring-1 ring-white/20 flex items-center justify-center flex-shrink-0">
                    <Clock className="h-5 w-5 sm:h-6 sm:w-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm sm:text-base font-semibold leading-tight">Heure actuelle</div>
                    <div className="mt-1 flex items-center gap-2 text-xs sm:text-sm text-ajemiua-primary-foreground/85">
                      <MapPin className="h-4 w-4" />
                      <span className="truncate">{locationLabel}</span>
                    </div>
                  </div>
                </div>

                <div className="text-center sm:text-right">
                  <div className="text-3xl sm:text-5xl font-bold tracking-tight tabular-nums leading-none">
                    {hasMounted && currentTime
                      ? currentTime.toLocaleTimeString("fr-FR", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })
                      : "--:--:--"}
                  </div>
                  <div className="mt-1 text-xs sm:text-sm text-ajemiua-primary-foreground/85">
                    {hasMounted && currentTime
                      ? currentTime.toLocaleDateString("fr-FR", {
                          weekday: "long",
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })
                      : ""}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Horaires des prières */}
          {isLoading ? (
            <div className="text-center text-sm text-ajemiua-muted-foreground">Chargement des horaires...</div>
          ) : null}
          <div className="sm:hidden -mx-4 px-4 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex flex-nowrap gap-4 pb-2 pr-4 snap-x snap-mandatory">
              {prayers.map((prayer, index) => (
                <Card
                  key={prayer.name}
                  className={`min-w-[220px] max-w-[220px] snap-start text-center transition-all duration-300 ${
                    index === currentPrayerIndex
                      ? "bg-ajemiua-secondary text-ajemiua-secondary-foreground shadow-lg"
                      : "hover:shadow-md"
                  }`}
                >
                  <CardHeader className="pb-2">
                    <CardTitle
                      className={`text-base ${
                        index === currentPrayerIndex ? "text-ajemiua-secondary-foreground" : "text-ajemiua-primary"
                      }`}
                    >
                      {prayer.name}
                    </CardTitle>
                    <div
                      className={`text-sm font-arabic ${
                        index === currentPrayerIndex
                          ? "text-ajemiua-secondary-foreground/80"
                          : "text-ajemiua-muted-foreground"
                      }`}
                    >
                      {prayer.arabic}
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div
                      className={`text-2xl font-bold ${
                        index === currentPrayerIndex ? "text-ajemiua-secondary-foreground" : "text-ajemiua-primary"
                      }`}
                    >
                      {prayer.time}
                    </div>
                    {index === currentPrayerIndex && <div className="text-xs mt-1 opacity-90">Prière actuelle</div>}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <div className="hidden sm:grid grid-cols-1 md:grid-cols-5 gap-4">
            {prayers.map((prayer, index) => (
              <Card
                key={prayer.name}
                className={`text-center transition-all duration-300 ${
                  index === currentPrayerIndex
                    ? "bg-ajemiua-secondary text-ajemiua-secondary-foreground shadow-lg scale-105"
                    : "hover:shadow-md"
                }`}
              >
                <CardHeader className="pb-2">
                  <CardTitle
                    className={`text-lg ${
                      index === currentPrayerIndex ? "text-ajemiua-secondary-foreground" : "text-ajemiua-primary"
                    }`}
                  >
                    {prayer.name}
                  </CardTitle>
                  <div
                    className={`text-sm font-arabic ${
                      index === currentPrayerIndex
                        ? "text-ajemiua-secondary-foreground/80"
                        : "text-ajemiua-muted-foreground"
                    }`}
                  >
                    {prayer.arabic}
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div
                    className={`text-2xl font-bold ${
                      index === currentPrayerIndex ? "text-ajemiua-secondary-foreground" : "text-ajemiua-primary"
                    }`}
                  >
                    {prayer.time}
                  </div>
                  {index === currentPrayerIndex && <div className="text-xs mt-1 opacity-90">Prière actuelle</div>}
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="text-center mt-8">
            <p className="text-sm sm:text-base text-ajemiua-muted-foreground">
              Les horaires peuvent varier légèrement selon la méthode de calcul. Consultez votre imam local pour
              confirmation.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
