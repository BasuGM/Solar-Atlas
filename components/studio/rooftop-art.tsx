'use client'

import { useId } from 'react'
import { number } from '@/lib/data'

function point(u: number, v: number) {
  return `${260 + 260 * u - 166 * v},${94 + 58 * u + 115 * v}`
}

export function RooftopArt({ capacity, compact = false }: { capacity: number; compact?: boolean }) {
  const id = useId()
  const columns = 6
  const tiles = Math.round(capacity * 1.5)
  const ground = Array.from({ length: 16 }, (_, n) => n)
  return (
    <div className={compact ? 'roof-art roof-art-compact' : 'roof-art'}>
      <svg viewBox="0 0 660 430" role="img" aria-label={`Illustration of roof with a ${number(capacity)} kilowatt solar array`}>
        <defs>
          <radialGradient id={`${id}-disc`}>
            <stop stopColor="#ffe073" /><stop offset="1" stopColor="#ffc700" />
          </radialGradient>
          <linearGradient id={`${id}-panel`} x2=".3" y2="1">
            <stop stopColor="#425d75" /><stop offset=".56" stopColor="#234662" /><stop offset="1" stopColor="#182e49" />
          </linearGradient>
        </defs>
        <g stroke="#34393c" strokeWidth="1" opacity=".7" aria-hidden>
          {ground.map(n => <path key={`a${n}`} d={`M${-320 + n * 75} 431L${235 + n * 75} 240`} />)}
          {ground.map(n => <path key={`b${n}`} d={`M0 ${245 + n * 20}L660 ${365 + n * 20}`} />)}
        </g>
        <circle cx="523" cy="108" r="69" fill={`url(#${id}-disc)`} />
        <path d="M452 108h144M523 33v150" stroke="#fff1bb" strokeWidth=".7" strokeDasharray="2 5" />
        <polygon points="94,209 354,267 354,406 94,350" fill="#252a2d" stroke="#758088" />
        <polygon points="354,267 605,218 605,358 354,406" fill="#181b1f" stroke="#676f76" />
        <polygon points="520,152 605,218 354,267" fill="#343f47" stroke="#89929a" />
        <polygon points="260,94 520,152 354,267 94,209" fill="#303841" stroke="#9aa4a9" />
        <path d="M108 348V230l229 51v110M368 386l222-42V237" stroke="#525d65" fill="none" />
        <polygon points="145,260 219,277 219,327 145,309" stroke="#88949c" fill="#11191f" />
        <path d="m182 268 0 49m-37-32 74 17" stroke="#63727f" />
        <polygon points="266,289 309,299 309,395 266,385" stroke="#64727b" fill="#131e26" />
        <polygon points="428,277 551,253 551,308 428,331" stroke="#7b8791" fill="#11191f" />
        <path d="m488 266 0 53m-60-14 123-24" stroke="#61717e" />
        {Array.from({ length: 30 }, (_, index) => {
          const u = .085 + (index % columns) * .14
          const v = .08 + Math.floor(index / columns) * .17
          const on = index < tiles
          return (
            <g key={index}>
              <polygon points={[point(u, v), point(u + .124, v), point(u + .124, v + .143), point(u, v + .143)].join(' ')}
                fill={on ? `url(#${id}-panel)` : 'transparent'} stroke={on ? '#92afc3' : '#646e76'} strokeWidth={on ? '1' : '.5'}
                opacity={on ? 1 : .42} />
              {on && <path d={`M${point(u + .062, v)}L${point(u + .062, v + .143)}M${point(u, v + .048)}L${point(u + .124, v + .048)}M${point(u, v + .096)}L${point(u + .124, v + .096)}`}
                stroke="#7c9cac" strokeWidth=".7" />}
            </g>
          )
        })}
        <path d="M119 123H55v62m473 111h85v-39" fill="none" stroke="#d3ad36" strokeWidth="1" strokeDasharray="3 5" />
        <circle cx="119" cy="123" r="2.4" fill="#ffc700" /><circle cx="528" cy="296" r="2.4" fill="#ffc700" />
      </svg>
      <span className="mono roof-caption">{number(capacity)} kW · illustrative layout</span>
    </div>
  )
}
