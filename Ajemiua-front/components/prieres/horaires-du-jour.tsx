"use client"

import { Khatam, Surtitre } from "@/components/site/elements"
import { useHoraires } from "@/hooks/use-horaires"
import { useMaintenant } from "@/hooks/use-maintenant"
import { dateHegirienne, dateLongue } from "@/lib/dates"
import { dureeLisible, leverDuSoleil, PRIERES, prochainePriere } from "@/lib/prayer/horaires"
import { cn } from "@/lib/utils"

const MECQUE = { lat: 21.4225, lng: 39.8262 }
const ABIDJAN = { lat: 5.36, lng: -4.008 }

/** Cap initial (orthodromie) d'Abidjan vers la Kaaba, en degrés depuis le nord */
function capQibla(): number {
  const rad = (d: number) => (d * Math.PI) / 180
  const [p1, p2, dl] = [rad(ABIDJAN.lat), rad(MECQUE.lat), rad(MECQUE.lng - ABIDJAN.lng)]
  const y = Math.sin(dl) * Math.cos(p2)
  const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)
  return Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360)
}

const QIBLA = capQibla()

/** Boussole posée telle quelle, sans cadre autour */
function Boussole() {
  const points: [string, number, number, boolean][] = [
    ["N", 100, 44, true],
    ["E", 160, 105, false],
    ["S", 100, 168, false],
    ["O", 40, 105, false],
  ]
  return (
    <svg
      viewBox="0 0 200 200"
      role="img"
      aria-label={`Boussole : la Qibla est à ${QIBLA} degrés, vers le nord-est`}
      className="block size-[250px] drop-shadow-[0_18px_30px_rgba(11,74,49,.22)]"
    >
      <circle cx="100" cy="100" r="99" fill="#0B4A31" />
      <circle cx="100" cy="100" r="95" fill="none" stroke="#B8893B" strokeWidth="1.5" />
      <circle cx="100" cy="100" r="92" fill="#FFFFFF" stroke="#DCE5DF" strokeWidth="2" />
      {Array.from({ length: 12 }, (_, i) => (
        <line
          key={i}
          x1="100"
          y1="14"
          x2="100"
          y2={i % 3 === 0 ? 28 : 22}
          stroke="#B9CEC2"
          strokeWidth={i % 3 === 0 ? 2 : 1}
          transform={`rotate(${i * 30} 100 100)`}
        />
      ))}
      {points.map(([lettre, x, y, nord]) => (
        <text
          key={lettre}
          x={x}
          y={y}
          textAnchor="middle"
          className="font-sans"
          fontSize={nord ? 13 : 12}
          fontWeight={nord ? 700 : 400}
          fill={nord ? "#0B4A31" : "#6B7A72"}
        >
          {lettre}
        </text>
      ))}
      <g transform={`rotate(${QIBLA} 100 100)`}>
        <path d="M100 30 L110 100 L100 92 L90 100 Z" fill="#1A8CC8" />
        <path d="M100 170 L110 100 L100 108 L90 100 Z" fill="#DCE5DF" />
        <rect x="93" y="20" width="14" height="14" rx="2" fill="#0F1F18" />
        <rect x="93" y="24" width="14" height="3" fill="#B8893B" />
      </g>
      <circle cx="100" cy="100" r="6" fill="#0B4A31" />
    </svg>
  )
}

export function HorairesDuJour() {
  const horaires = useHoraires()
  const maintenant = useMaintenant()
  const prochaine = maintenant ? prochainePriere(horaires, maintenant) : null

  return (
    <section className="px-5 sm:px-10">
      <div className="relative mx-auto flex max-w-[1280px] flex-wrap items-stretch gap-6">
        <div className="flex min-w-0 flex-[2.4_1_min(100%,640px)] flex-col gap-6 rounded-[28px] border border-trait bg-white p-6 shadow-[0_30px_70px_rgba(11,74,49,.12)] sm:p-9">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-2">
              <Surtitre>Aujourd’hui à {horaires.ville}</Surtitre>
              <span className="min-h-[35px] font-serif text-[26px] leading-[1.1] sm:text-[32px]">
                {maintenant && `${dateLongue(maintenant)} · ${dateHegirienne(maintenant)}`}
              </span>
            </div>
            {maintenant && (
              <span className="inline-flex items-center gap-2.5 rounded-full bg-brume px-4 py-2.5 text-sm text-texte">
                <span aria-hidden="true" className="size-2 rounded-full bg-bleu" />
                Lever du soleil {leverDuSoleil(maintenant)}
              </span>
            )}
          </div>

          <ul className="flex flex-wrap gap-3">
            {PRIERES.map(({ cle, nom, arabe }, i) => {
              const active = prochaine?.index === i
              return (
                <li
                  key={cle}
                  className={cn(
                    "flex min-w-0 flex-[1_1_130px] flex-col gap-1.5 rounded-[20px] px-5 py-[22px]",
                    active ? "bg-bleu-fonce text-white shadow-[0_16px_34px_rgba(26,140,200,.35)]" : "bg-brume",
                  )}
                >
                  <div className="flex items-baseline justify-between">
                    <span className="text-[15px] font-bold">{nom}</span>
                    <span lang="ar" className={cn("font-arabic text-xl", !active && "text-vert")}>
                      {arabe}
                    </span>
                  </div>
                  <span className={cn("font-serif text-[44px] leading-none tabular-nums", !active && "text-vert")}>
                    {horaires[cle]}
                  </span>
                  <span className={cn("text-[13px]", active ? "font-semibold text-bleu-pale" : "text-discret")}>
                    {active && prochaine
                      ? `Prochaine · dans ${dureeLisible(prochaine.minutes)}`
                      : horaires.iqama?.[cle]
                        ? `Iqama ${horaires.iqama[cle]}`
                        : "Adhan"}
                  </span>
                </li>
              )
            })}
          </ul>

          <p className="flex flex-wrap items-center gap-3.5 rounded-2xl bg-[#FBF6EA] px-5 py-4 text-[15px] text-[#5C4410]">
            <span lang="ar" className="font-arabic text-[22px] text-[#8A6420]">
              الجمعة
            </span>
            <span>
              <strong>Vendredi</strong> · prière du Jumu’a{horaires.jumua ? ` à ${horaires.jumua}` : ""} à la mosquée principale du
              Campus 2 : arrivez avant la khutba.
            </span>
          </p>
        </div>

        <div className="flex min-w-0 flex-[1_1_300px] flex-col items-center justify-center gap-[18px] px-2 py-3 text-center text-vert">
          <span className="inline-flex items-center gap-2.5 text-[13px] font-bold uppercase tracking-[.14em] text-surtitre">
            <Khatam />
            Direction de la Qibla
          </span>
          <Boussole />
          <span className="font-serif text-[30px] leading-none">
            {QIBLA}° <span className="text-lg text-[#4A6357]">nord-est</span>
          </span>
          <span className="max-w-[24em] text-sm leading-[1.55] text-[#4A6357]">
            Depuis Abidjan vers La Mecque. La direction est aussi indiquée dans chaque espace.
          </span>
        </div>
      </div>
    </section>
  )
}
