"use client"

import { api } from "@/lib/api"
import { useEffect, useState, type ReactNode } from "react"
import { Bouton } from "@/components/site/elements"
import { useMaintenant } from "@/hooks/use-maintenant"
import { formater, jourISO } from "@/lib/dates"
import { cn } from "@/lib/utils"
import type { RappelIslamique } from "@/types"

export type Genre = "verset" | "hadith" | "doua"

export interface Rappel {
  genre: Genre
  arabe: string
  traduction: string
  reference: string
  /** Nom de la sourate en arabe */
  sourate?: string
  /** Jour d'affichage prévu par le bureau (YYYY-MM-DD) */
  date?: string | null
}

/**
 * Le rappel d'un jour, le même pour tout le monde : celui que le bureau a daté de ce jour,
 * sinon, à tour de rôle, un de ceux sans date (tous s'il n'y en a pas).
 */
export function rappelPour(rappels: Rappel[], date: Date): Rappel {
  const prevu = rappels.find((r) => r.date === jourISO(date))
  if (prevu) return prevu
  const sansDate = rappels.filter((r) => !r.date)
  const liste = sansDate.length ? sansDate : rappels
  const jour = Math.floor(date.getTime() / 86_400_000)
  return liste[((jour % liste.length) + liste.length) % liste.length]
}

const CARTOUCHE: Record<Genre, string> = { verset: "قرآن كريم", hadith: "حديث شريف", doua: "دعاء" }

// Affichés quand l'association n'a pas encore publié de rappel
export const RAPPELS_DE_BASE: Rappel[] = [
  {
    genre: "verset",
    arabe: "وَقُل رَّبِّ زِدْنِي عِلْمًا",
    traduction: "Et dis : Ô mon Seigneur, accroît mes connaissances !",
    reference: "Sourate Ta-Ha (20), verset 114",
    sourate: "سُورَةُ طه",
  },
  {
    genre: "hadith",
    arabe: "طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ",
    traduction: "La recherche du savoir est une obligation pour tout musulman.",
    reference: "Rapporté par Ibn Majah",
  },
  {
    genre: "verset",
    arabe: "وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا",
    traduction: "Et quiconque craint Allah, Il lui donnera une issue favorable.",
    reference: "Sourate At-Talaq (65), verset 2",
    sourate: "سُورَةُ الطلاق",
  },
  {
    genre: "hadith",
    arabe: "الْمُؤْمِنُ لِلْمُؤْمِنِ كَالْبُنْيَانِ يَشُدُّ بَعْضُهُ بَعْضًا",
    traduction:
      "Le croyant est pour le croyant comme une construction dont les parties se soutiennent mutuellement.",
    reference: "Rapporté par Al-Bukhari et Muslim",
  },
]

export function depuisApi(r: RappelIslamique): Rappel {
  const genre: Genre = r.type === "Hadith" ? "hadith" : r.type === "Verset Coranique" ? "verset" : "doua"
  const reference = genre === "hadith" && r.rapporter_par ? `Rapporté par ${r.rapporter_par}` : r.source || ""
  return { genre, arabe: r.contenu_arabe || "", traduction: r.traduction || "", reference, date: r.date_prevue }
}

/** Grain du papier, double filet doré et fleurons d'angle */
function DecorPage({ id }: { id: string }) {
  return (
    <span aria-hidden="true">
      <svg className="pointer-events-none absolute inset-0 size-full opacity-[.22] mix-blend-multiply">
        <filter id={id}>
          <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3" />
          <feColorMatrix values="0 0 0 0 .45  0 0 0 0 .36  0 0 0 0 .22  0 0 0 .55 0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${id})`} />
      </svg>
      <span className="absolute inset-4 rounded-[4px] border-2 border-or/75 shadow-[inset_0_0_0_5px_#F7F0DF,inset_0_0_0_6px_rgba(184,137,59,.55)] sm:inset-6" />
      {["left-1.5 top-1.5 sm:left-3.5 sm:top-3.5", "right-1.5 top-1.5 sm:right-3.5 sm:top-3.5", "bottom-1.5 left-1.5 sm:bottom-3.5 sm:left-3.5", "bottom-1.5 right-1.5 sm:bottom-3.5 sm:right-3.5"].map((coin) => (
        <svg key={coin} width="26" height="26" viewBox="0 0 26 26" className={cn("absolute", coin)}>
          <path d="M13 2 L16 10 L24 13 L16 16 L13 24 L10 16 L2 13 L10 10 Z" fill="#B8893B" opacity=".85" />
          <circle cx="13" cy="13" r="2.6" fill="#0B4A31" />
        </svg>
      ))}
    </span>
  )
}

const LUEUR = "radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.55) 0%, rgba(255,255,255,0) 60%)"

function Page({ cote, children }: { cote: "gauche" | "droite"; children: ReactNode }) {
  const papier =
    cote === "gauche"
      ? "linear-gradient(90deg, #E9DCBF 0%, #F6EEDB 6%, #F8F1E0 70%, #EADBB9 92%, #CDBA92 100%)"
      : "linear-gradient(90deg, #CDBA92 0%, #EADBB9 8%, #F8F1E0 30%, #F6EEDB 94%, #E9DCBF 100%)"
  return (
    <div
      className={cn(
        "relative flex min-w-0 flex-1 flex-col justify-center gap-[18px] px-9 py-12 text-[#2B2116] sm:px-[52px] sm:py-[58px]",
        cote === "droite" && "items-center text-center max-md:order-first",
      )}
      style={{ background: `${LUEUR}, ${papier}` }}
    >
      <DecorPage id={`grain-${cote}`} />
      {children}
    </div>
  )
}

/** Le rappel du jour, présenté comme un livre ouvert */
export function RappelDuJour() {
  const maintenant = useMaintenant()
  const [rappels, setRappels] = useState<Rappel[]>(RAPPELS_DE_BASE)
  const [recul, setRecul] = useState(0)

  useEffect(() => {
    let annule = false
    api.rappels.listerPublic().then(
      (liste) => {
        const publies = liste.filter((r) => r.contenu_arabe || r.traduction).map(depuisApi)
        if (!annule && publies.length) setRappels(publies)
      },
      () => undefined, // API absente : on garde les rappels de base
    )
    return () => {
      annule = true
    }
  }, [])

  // Un rappel par jour, le même pour tout le monde
  const date = maintenant ? new Date(maintenant.getTime() - recul * 86_400_000) : null
  const rappel = rappelPour(rappels, date ?? new Date(0))
  const longueur = rappel.arabe.length

  return (
    <section aria-label="Rappel du jour" className="px-3 pb-5 pt-10 sm:px-10">
      <div className="mx-auto flex max-w-[940px] flex-col items-center gap-12">
        <div className="relative w-full p-2.5 pb-3.5 sm:p-3.5 sm:pb-[18px]">
          <span
            aria-hidden="true"
            className="absolute -bottom-[26px] left-[4%] right-[4%] h-[50px] rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(20,30,25,.35)_0%,rgba(20,30,25,0)_70%)]"
          />
          {/* couverture en cuir */}
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-[14px] bg-[linear-gradient(90deg,#0A3B27_0%,#0E4A32_48%,#072C1D_50%,#0E4A32_52%,#0A3B27_100%)] shadow-[0_30px_60px_rgba(10,30,20,.35),inset_0_0_0_2px_rgba(184,137,59,.55),inset_0_0_0_6px_#0A3B27,inset_0_0_0_7px_rgba(184,137,59,.35)]"
          />
          {/* tranche des pages */}
          <span
            aria-hidden="true"
            className="absolute inset-x-1.5 bottom-1.5 top-2 rounded-md bg-[repeating-linear-gradient(0deg,#E8DCC0_0_1px,#D8C8A4_1px_2px)] sm:inset-x-2 sm:bottom-2 sm:top-2.5"
          />

          <div aria-live="polite" className="relative flex min-h-[470px] flex-col overflow-hidden rounded-md md:flex-row">
            <Page cote="gauche">
              <span className="relative text-xs font-bold uppercase tracking-[.16em] text-vert">
                {recul === 0 ? "Rappel du jour" : "Rappel"}
                {date && ` · ${formater(date, { day: "numeric", month: "short" })}`}
              </span>
              {rappel.traduction && (
                <p className="relative font-serif text-[clamp(22px,2.2vw,28px)] italic leading-[1.45]">
                  « {rappel.traduction} »
                </p>
              )}
              <span aria-hidden="true" className="relative h-0.5 w-[60px] bg-or" />
              <span className="relative text-[13px] font-semibold text-[#6B5A44]">{rappel.reference}</span>
            </Page>

            {/* pli central */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-1/2 z-[2] hidden w-[60px] -translate-x-1/2 bg-[linear-gradient(90deg,rgba(80,60,30,0)_0%,rgba(80,60,30,.28)_45%,rgba(40,30,15,.45)_50%,rgba(80,60,30,.28)_55%,rgba(80,60,30,0)_100%)] md:block"
            />

            <Page cote="droite">
              <span
                dir="rtl"
                lang="ar"
                className="relative rounded-full border-[1.5px] border-or bg-vert/90 px-[26px] py-1 font-arabic text-[19px] text-[#F3E3BE]"
              >
                {rappel.sourate ?? CARTOUCHE[rappel.genre]}
              </span>
              {rappel.genre === "verset" && (
                <span dir="rtl" lang="ar" className="relative font-arabic text-[21px] text-[#4A3A26]">
                  بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                </span>
              )}
              <p
                dir="rtl"
                lang="ar"
                className={cn(
                  "relative font-arabic leading-[1.75] text-[#1E160D]",
                  longueur > 220 ? "text-[24px]" : longueur > 90 ? "text-[32px]" : longueur > 45 ? "text-[40px]" : "text-[clamp(42px,4.8vw,62px)]",
                )}
              >
                {rappel.arabe}
              </p>
            </Page>
          </div>

          {/* ruban marque-page */}
          <span
            aria-hidden="true"
            className="absolute -bottom-[34px] left-[62%] h-[58px] w-4 bg-[linear-gradient(90deg,#1A8CC8,#2AA8E0_50%,#1A8CC8)] [clip-path:polygon(0_0,100%_0,100%_100%,50%_82%,0_100%)]"
          />
        </div>

        {rappels.length > 1 && (
          <div className="flex flex-wrap justify-center gap-3">
            <Bouton variante="discret" onClick={() => setRecul((r) => (r + 1) % rappels.length)}>
              Rappel précédent
            </Bouton>
            {recul > 0 && (
              <Bouton variante="vert" onClick={() => setRecul(0)}>
                Revenir au rappel du jour
              </Bouton>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
