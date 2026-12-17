"use client"

import { Clock } from "lucide-react"
import { useHoraires } from "@/hooks/use-horaires"
import { useMaintenant } from "@/hooks/use-maintenant"
import { dateHegirienne, dateLongue } from "@/lib/dates"
import { dureeLisible, enMinutes, minutesDuJour, PRIERES, prochainePriere } from "@/lib/prayer/horaires"
import { cn } from "@/lib/utils"

const COURBE = "M40 180 Q500 -60 960 180"
const abscisse = (t: number) => 40 + 920 * t
const ordonnee = (t: number) => 180 * ((1 - t) ** 2 + t ** 2) - 120 * t * (1 - t)

/** Positions utilisées tant que les horaires ne sont pas connus */
const POSITIONS_PAR_DEFAUT = [0, 0.5, 0.74, 0.92, 1]

/** La course du soleil, de Fajr à Isha, avec la prochaine prière mise en avant */
export function JourEnPrieres({ className }: { className?: string }) {
  const horaires = useHoraires()
  const maintenant = useMaintenant()
  const prochaine = maintenant ? prochainePriere(horaires, maintenant) : null

  const temps = PRIERES.map((p) => enMinutes(horaires[p.cle]))
  const fajr = temps[0]
  const isha = temps[4]
  const connus = temps.every((t) => t !== null) && fajr !== null && isha !== null && isha > fajr
  const position = (minutes: number) =>
    connus ? Math.min(1, Math.max(0, (minutes - fajr) / (isha - fajr))) : 0
  const positions = connus ? temps.map((t) => position(t as number)) : POSITIONS_PAR_DEFAUT
  const soleil = connus && maintenant ? position(minutesDuJour(maintenant)) : 0
  const priere = prochaine ? PRIERES[prochaine.index] : null

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-10 gap-y-7 rounded-[28px] bg-white p-6 text-encre shadow-[0_30px_70px_rgba(11,74,49,.18)] sm:px-9 sm:pb-6 sm:pt-8",
        className,
      )}
    >
      <div className="flex max-w-[300px] flex-[1_1_250px] flex-col gap-2.5">
        <span className="text-[13px] font-bold uppercase tracking-[.14em] text-surtitre">Prochaine prière</span>
        {priere && prochaine ? (
          <>
            <span className="flex items-baseline gap-3.5 text-vert">
              <span className="font-serif text-[60px] leading-none">{priere.nom}</span>
              <span lang="ar" className="font-arabic text-[30px]">
                {priere.arabe}
              </span>
            </span>
            <span className="inline-flex items-center gap-2 self-start rounded-full bg-bleu-pale px-3.5 py-2 text-[15px] font-bold text-surtitre">
              <Clock className="size-4" aria-hidden="true" />
              {horaires[priere.cle]} · dans {dureeLisible(prochaine.minutes)}
            </span>
          </>
        ) : (
          <span className="text-base leading-normal text-gris">Horaires momentanément indisponibles.</span>
        )}
        <span className="min-h-[21px] text-sm text-gris">
          {maintenant && `${dateLongue(maintenant)} · ${dateHegirienne(maintenant)} · ${horaires.ville}`}
        </span>
      </div>

      {/* Téléphone : liste lisible */}
      <ul className="grid w-full grid-cols-5 gap-1 text-center sm:hidden">
        {PRIERES.map(({ cle, nom }, i) => (
          <li
            key={cle}
            className={cn(
              "flex flex-col gap-0.5 rounded-xl px-0.5 py-2.5",
              prochaine?.index === i ? "bg-bleu-fonce text-white" : "bg-brume",
            )}
          >
            <span className="text-[11px]">{nom}</span>
            <span className="text-sm font-bold tabular-nums">{horaires[cle]}</span>
          </li>
        ))}
      </ul>

      <div className="hidden min-w-0 flex-[999_1_560px] sm:block">
        <svg
          viewBox="0 0 1000 250"
          role="img"
          aria-label={`Horaires de prière du jour : ${PRIERES.map((p) => `${p.nom} ${horaires[p.cle]}`).join(", ")}`}
          className="block h-auto w-full font-sans"
        >
          <defs>
            <clipPath id="jour-ecoule">
              <rect x="0" y="0" width={abscisse(soleil)} height="250" />
            </clipPath>
          </defs>
          <line x1="20" y1="180" x2="980" y2="180" stroke="#E4EAE6" strokeWidth="2" />
          <path d={COURBE} fill="none" stroke="#D5E3DA" strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" />
          {soleil > 0 && (
            <path d={COURBE} fill="none" stroke="#0B4A31" strokeWidth="4" strokeLinecap="round" clipPath="url(#jour-ecoule)" />
          )}
          {PRIERES.map(({ cle, nom }, i) => {
            const t = positions[i]
            const x = abscisse(t)
            const y = ordonnee(t)
            const active = prochaine?.index === i
            const passee = connus && Boolean(maintenant) && soleil >= t
            // Près de l'horizon, les libellés passent sous la ligne ; Maghrib s'écarte d'Isha
            const bas = y > 130
            const tx = i === 3 ? Math.min(x, 862) : i === 4 ? 955 : x
            const ty = bas ? 214 : y + 38
            return (
              <g key={cle} textAnchor="middle" fontSize="17">
                <circle
                  cx={x}
                  cy={y}
                  r={active ? 13 : 8}
                  fill={active ? "#2AA8E0" : passee ? "#0B4A31" : "#FFFFFF"}
                  stroke={active ? "#FFFFFF" : "#0B4A31"}
                  strokeWidth={active ? 4 : 3}
                />
                <text x={tx} y={ty} fill={active ? "#075A85" : "#4B5B53"} fontWeight={active ? 700 : 400}>
                  {nom}
                </text>
                <text x={tx} y={ty + 26} fontSize="21" fontWeight="700" fill={active ? "#075A85" : "#0F1F18"}>
                  {horaires[cle]}
                </text>
              </g>
            )
          })}
          {soleil > 0 && soleil < 1 && (
            <g transform={`translate(${abscisse(soleil)} ${ordonnee(soleil)})`}>
              <circle r="26" fill="#F1D9A6" opacity=".45" />
              <rect x="-12" y="-12" width="24" height="24" fill="#E8B755" />
              <rect x="-12" y="-12" width="24" height="24" fill="#E8B755" transform="rotate(45)" />
            </g>
          )}
        </svg>
      </div>
    </div>
  )
}
