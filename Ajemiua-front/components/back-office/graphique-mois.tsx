/**
 * Histogramme sur 12 mois, en SVG simple : les deux mois les plus forts en vert foncé,
 * le mois en cours en pointillés.
 */
const MOIS = ["Janv.", "Févr.", "Mars", "Avr.", "Mai", "Juin", "Juil.", "Août", "Sept.", "Oct.", "Nov.", "Déc."]

export function GraphiqueMois({
  valeurs,
  moisEnCours,
  label,
}: {
  /** 12 valeurs, de janvier à décembre */
  valeurs: number[]
  /** 0 = janvier ; -1 si l'année est terminée */
  moisEnCours: number
  label: string
}) {
  const max = Math.max(1, ...valeurs)
  const forts = [...valeurs]
    .map((v, i) => ({ v, i }))
    .filter(({ v }) => v > 0)
    .sort((a, b) => b.v - a.v)
    .slice(0, 2)
    .map(({ i }) => i)
  const base = 210
  const haut = 170
  return (
    <svg viewBox="0 0 700 245" width="100%" role="img" aria-label={label} className="block font-sans">
      {valeurs.map((v, i) => {
        const x = 12 + i * 58
        const h = Math.max(3, (v / max) * haut)
        const fort = forts.includes(i)
        const enCours = i === moisEnCours
        return (
          <g key={MOIS[i]}>
            <rect
              x={x}
              y={base - h}
              width={34}
              height={h}
              rx={5}
              fill={enCours ? "#EAF2EE" : fort ? "#0B4A31" : "#8FB3A1"}
              stroke={enCours ? "#0B4A31" : undefined}
              strokeWidth={enCours ? 1.2 : undefined}
              strokeDasharray={enCours ? "4 3" : undefined}
            />
            <text
              x={x + 17}
              y={base - h - 7}
              textAnchor="middle"
              fontSize={12}
              fontWeight={fort ? 700 : 500}
              fill={fort ? "#0F1F18" : "#4B5B53"}
            >
              {v}
            </text>
            <text x={x + 17} y={232} textAnchor="middle" fontSize={12} fill="#4B5B53">
              {MOIS[i]}
            </text>
          </g>
        )
      })}
      <line x1={0} x2={700} y1={base} y2={base} stroke="#D5DED8" />
    </svg>
  )
}
