"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { BookOpen, Quote, Loader2 } from "lucide-react"
import { DataService } from "@/lib/api/data"
import type { RappelIslamique } from "@/types"
import { motion } from "framer-motion"
import { FadeIn } from "@/components/animations/fade-in"
import { ScaleIn } from "@/components/animations/scale-in"

interface IslamicReminder {
  type: "verset" | "hadith" | "doua"
  text: string
  reference: string
  translation?: string
}

export function IslamicReminderSection() {

  const islamicReminders: IslamicReminder[] = [
    {
      type: "verset",
      text: "وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا",
      translation: "Et quiconque craint Allah, Il lui donnera une issue favorable.",
      reference: "Sourate At-Talaq, verset 2",
    },
    {
      type: "hadith",
      text: "طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ",
      translation: "La recherche du savoir est une obligation pour tout musulman.",
      reference: "Rapporté par Ibn Majah",
    },
    {
      type: "verset",
      text: "وَقُل رَّبِّ زِدْنِي عِلْمًا",
      translation: 'Et dis : "Ô mon Seigneur, accroît mes connaissances !"',
      reference: "Sourate Ta-Ha, verset 114",
    },
    {
      type: "hadith",
      text: "الْمُؤْمِنُ لِلْمُؤْمِنِ كَالْبُنْيَانِ يَشُدُّ بَعْضُهُ بَعْضًا",
      translation: "Le croyant est pour le croyant comme une construction dont les parties se soutiennent mutuellement.",
      reference: "Rapporté par Al-Bukhari et Muslim",
    },
  ]
  
  const [currentReminder, setCurrentReminder] = useState<IslamicReminder>(islamicReminders[0])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true)
        const apiReminders = await DataService.getPublicRappelsIslamiques()
        if (!apiReminders.length) {
          const randomIndex = Math.floor(Math.random() * islamicReminders.length)
          setCurrentReminder(islamicReminders[randomIndex])
          return
        }

        const randomIndex = Math.floor(Math.random() * apiReminders.length)
        const reminder = apiReminders[randomIndex]
        const reminderType =
          reminder.type === 'Hadith'
            ? 'hadith'
            : reminder.type === 'Verset Coranique'
              ? 'verset'
              : 'doua'

        setCurrentReminder({
          type: reminderType,
          text: reminder.contenu_arabe || '',
          translation: reminder.traduction || undefined,
          reference:
            reminder.type === 'Hadith'
              ? (reminder.rapporter_par || '')
              : reminder.type === 'Verset Coranique'
                ? (reminder.source || '')
                : (reminder.source || ''),
        })
      } catch (_error) {
        const randomIndex = Math.floor(Math.random() * islamicReminders.length)
        setCurrentReminder(islamicReminders[randomIndex])
      } finally {
        setIsLoading(false)
      }
    }

    load()
  }, [])

  return (
    <section className="py-12 sm:py-16 bg-ajemiua-muted">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <BookOpen className="h-6 w-6 text-ajemiua-primary" />
            <h2 className="text-xl sm:text-2xl font-bold text-ajemiua-primary">Rappel Islamique du Jour</h2>
          </div>
          <p className="text-ajemiua-muted-foreground">Une parole de sagesse pour illuminer votre journée</p>
        </div>

        <Card className="border-ajemiua-primary/20 shadow-lg">
          <CardContent className="p-5 sm:p-8">
            <div className="text-center space-y-6">
              <Quote className="h-12 w-12 text-ajemiua-primary mx-auto opacity-50" />

              <div className="space-y-4">
                {isLoading ? (
                  <div className="flex justify-center py-6">
                    <Loader2 className="h-6 w-6 animate-spin text-ajemiua-primary" />
                  </div>
                ) : (
                  <p className="text-2xl font-arabic leading-relaxed text-ajemiua-primary" dir="rtl">
                    {currentReminder.text}
                  </p>
                )}

                {currentReminder.translation && (
                  <p className="text-base sm:text-lg text-gray-700 italic leading-relaxed">"{currentReminder.translation}"</p>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      currentReminder.type === "verset"
                        ? "bg-ajemiua-primary text-ajemiua-primary-foreground"
                        : "bg-ajemiua-secondary text-ajemiua-secondary-foreground"
                    }`}
                  >
                    {currentReminder.type === "verset" ? "Verset" : currentReminder.type === 'hadith' ? 'Hadith' : 'Doua'}
                  </span>
                  <span className="text-sm text-ajemiua-muted-foreground">
                    {currentReminder.type === 'hadith' && currentReminder.reference ? 'Rapporté par: ' : ''}
                    {currentReminder.reference}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
