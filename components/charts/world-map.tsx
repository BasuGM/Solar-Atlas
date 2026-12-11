'use client'

import { useId, useMemo, useRef, useState } from 'react'
import { formatValue, metrics, number, ranked, valueFor, WORLD } from '@/lib/data'
import type { GrowthData, Metric, WorldMapData } from '@/lib/data'

const ramp = ['#dbe7f1', '#a6c3dc', '#6a96bd', '#3e6d97', '#1a4169']
const negativeColor = '#986284'
const zeroColor = '#fcfcfc'

function useMapScale(data: GrowthData, metric: Metric) {
  return useMemo(() => {
    let maximum = 0
    let negative = false
    for (const [id, years] of Object.entries(data.rows)) {
      if (id === WORLD) continue
      for (const row of Object.values(years)) {
        const value = row[metrics[metric].column]
        if (value !== null) maximum = Math.max(value, maximum)
        if (value !== null && value < 0) negative = true
      }
    }
    return { cuts: [.001, .01, .05, .2, 1].map(fraction => maximum * fraction), negative }
  }, [data, metric])
}

export function WorldMap({ data, geography, year, metric, selected, onSelect }: {
  data: GrowthData; geography: WorldMapData; year: number; metric: Metric;
  selected: readonly string[]; onSelect: (id: string) => void
}) {
  const missingId = useId()
  const titleId = useId()
  const unit = metrics[metric].unit
  const [hovered, setHovered] = useState<string | null>(null)
  const [focused, setFocused] = useState<string | null>(null)
  const elements = useRef(new Map<string, SVGPathElement>())
  const byId = useMemo(() => new Map(data.entities.map(entity => [entity.id, entity.name])), [data.entities])
  const scale = useMapScale(data, metric)
  const sortedIds = useMemo(() => Array.from(new Set(geography.paths.map(path => path.id)))
    .filter(id => byId.has(id)).sort((a, b) => (byId.get(a) ?? '').localeCompare(byId.get(b) ?? '')), [byId, geography.paths])
  const first = focused ?? selected.find(id => sortedIds.includes(id)) ?? (sortedIds.includes('IND') ? 'IND' : sortedIds[0])
  const active = hovered ?? focused ?? selected[0] ?? null
  const activeName = active ? byId.get(active) ?? geography.paths.find(path => path.id === active)?.name : null
  const activeValue = active ? valueFor(data, active, year, metric) : null

  function fill(value: number | null) {
    if (value === null) return `url(#${missingId})`
    if (value < 0) return negativeColor
    if (value === 0) return zeroColor
    const index = scale.cuts.findIndex(cut => value <= cut)
    return ramp[index < 0 ? 4 : index]
  }

  function moveFocus(event: React.KeyboardEvent<SVGPathElement>, id: string) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect(id)
      return
    }
    const direction = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
    if (!direction || !sortedIds.length) return
    event.preventDefault()
    const currentIndex = sortedIds.indexOf(id)
    const next = sortedIds[(currentIndex + direction + sortedIds.length) % sortedIds.length]
    elements.current.get(next)?.focus()
  }
  return (
    <div className="map-widget">
      <div className="map-inspector" data-testid="map-inspector">
        <span className="mono">{year} · {metrics[metric].short}</span>
        <strong>{activeName ? `${activeName} · ${formatValue(activeValue, unit)}` : 'Select a country to inspect it'}</strong>
      </div>
      <svg className="world-map" viewBox="0 0 1000 500" aria-labelledby={titleId}>
        <title id={titleId}>{metrics[metric].label} by country in {year}. Arrow keys move between countries. Enter selects.</title>
        <defs>
          <pattern id={missingId} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <rect width="7" height="7" fill="#e1e2e4" /><path d="M0 0v7" stroke="#b0b4b9" strokeWidth="2" />
          </pattern>
        </defs>
        <g className="map-guides" fill="none" stroke="#d8dde0" strokeWidth="1" strokeDasharray="3 7" aria-hidden>
          <path d="M40 120H960M20 205H980M20 293H980M40 378H960M251 21V474M500 12V488M749 21V474" />
        </g>
        {geography.paths.map(({ id, name, d }) => {
          const value = valueFor(data, id, year, metric)
          const interactive = byId.has(id)
          const picked = selected.includes(id)
          return (
            <path key={id} d={d} fill={picked && value !== null ? '#ffc700' : fill(value)} className={picked ? 'map-country map-selected' : 'map-country'}
              ref={element => { if (element) elements.current.set(id, element); else elements.current.delete(id) }}
              role={interactive ? 'button' : undefined} tabIndex={interactive && first === id ? 0 : -1}
              aria-label={`${byId.get(id) ?? name}: ${formatValue(value, unit)} in ${year}`}
              aria-pressed={interactive ? picked : undefined}
              onPointerEnter={() => setHovered(id)} onPointerLeave={() => setHovered(null)}
              onFocus={interactive ? () => { setFocused(id); setHovered(null) } : undefined}
              onBlur={() => setHovered(null)}
              onClick={interactive ? () => { setFocused(id); onSelect(id) } : undefined}
              onKeyDown={interactive ? event => moveFocus(event, id) : undefined} />
          )
        })}
      </svg>
      <div className="map-key mono" aria-label={`Color scale in ${unit}`}>
        <span><i style={{ background: zeroColor }} />0</span>
        {scale.cuts.map((cut, index) => cut > 0 && <span key={index}>
          <i style={{ background: ramp[index] }} />≤ {number(cut, cut < 1 ? 3 : 1)}
        </span>)}
        <span>{unit}</span>
        {selected.length > 0 && <span><i style={{ background: '#ffc700' }} />Selected</span>}
        {scale.negative && <span><i style={{ background: negativeColor }} />Negative</span>}
        <span><i className="missing-swatch" />No data</span>
      </div>
    </div>
  )
}

export function Rankings({ data, metric, year, selected, onSelect, limit = 8 }: {
  data: GrowthData; metric: Metric; year: number; selected: readonly string[];
  onSelect: (id: string) => void; limit?: number
}) {
  const values = ranked(data, year, metric).slice(0, limit)
  const maximum = Math.max(...values.map(row => Math.abs(row.value)), 1)
  return (
    <div className="rankings">
      <div className="ranking-heading"><h3>Country ranking</h3><span className="mono">{year} · {metrics[metric].unit}</span></div>
      {values.length ? <ol>
        {values.map((entry, index) => (
          <li key={entry.id}>
            <button type="button" onClick={() => onSelect(entry.id)} aria-pressed={selected.includes(entry.id)}
              aria-label={`Compare ${entry.name}, ${formatValue(entry.value, metrics[metric].unit)}`}>
              <span className="rank-position mono">{String(index + 1).padStart(2, '0')}</span>
              <span className="rank-copy">
                <span><strong>{entry.name}</strong><span className="mono">{number(entry.value, 2)}</span></span>
                <span className="rank-track"><i style={{ width: `${Math.abs(entry.value) / maximum * 100}%`,
                  background: entry.value < 0 ? negativeColor : undefined }} /></span>
              </span>
            </button>
          </li>
        ))}
      </ol> : <p>No countries reported this metric for {year}.</p>}
    </div>
  )
}
