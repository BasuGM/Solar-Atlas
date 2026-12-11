'use client'

import { useId, useState } from 'react'
import { Choices } from '@/components/controls'

const layers = [
  { value: 'glass', label: 'Front glass', height: 62, fill: '#aac6d4', detail: 'Tempered front glass lets light reach the cells while protecting the module from weather and impact.' },
  { value: 'encapsulant', label: 'Encapsulant', height: 110, fill: '#cfbd72', detail: 'Layers of clear polymer bond the stack and cushion the cells. An encapsulant sits above and below the cell circuit.' },
  { value: 'cells', label: 'PV cells', height: 160, fill: '#3f739c', detail: 'The semiconductor absorbs light. An internal electric field separates generated charges, and metal contacts collect direct current.' },
  { value: 'rear', label: 'Rear protection', height: 236, fill: '#99a2a6', detail: 'A backsheet or rear glass protects the sealed cells from moisture and wear. Rear glass can also let light reach bifacial cells.' },
  { value: 'frame', label: 'Frame', height: 282, fill: '#bcc9cf', detail: 'The frame supports the sealed laminate and provides mounting points. Frameless modules use different mounting hardware.' },
  { value: 'junction', label: 'Junction box', height: 340, fill: '#6a7985', detail: 'The rear junction box makes protected connections between the module circuit and external cables. Bypass diodes can give current a path around shaded cell groups.' },
] as const

type Layer = typeof layers[number]['value']

function panelPoint(u: number, v: number, y: number) {
  return `${206 + 332 * u - 125 * v},${y + 52 * u + 68 * v}`
}

function plane(y: number) {
  return [panelPoint(0, 0, y), panelPoint(1, 0, y), panelPoint(1, 1, y), panelPoint(0, 1, y)].join(' ')
}

function LayerDrawing({ item, active, onSelect }: {
  item: typeof layers[number]; active: boolean; onSelect: (value: Layer) => void
}) {
  const { height: y, value } = item
  const stroke = active ? '#ffc700' : '#8aa1ae'
  const strokeWidth = active ? 2 : 1
  return (
    <g className="anatomy-layer" opacity={active ? 1 : .64} onClick={() => onSelect(value)}>
      {value === 'junction' ? (
        <>
          <path d={`M319 ${y + 47}l56 9 18-12-57-9z`} fill={item.fill} stroke={stroke} strokeWidth={strokeWidth} />
          <path d={`M319 ${y + 47}v14l56 9V56m0 14 18-12V44M391 ${y + 51}q23 14 43 13m-42-6q25 17 43 16`}
            fill="none" stroke={stroke} strokeWidth={strokeWidth} />
        </>
      ) : (
        <>
          <polygon points={plane(y)} fill={value === 'frame' ? 'none' : item.fill}
            fillOpacity={value === 'glass' || value === 'encapsulant' ? .54 : .88} stroke={stroke} strokeWidth={strokeWidth} />
          <path d={`M${panelPoint(0, 1, y)}l0 7 332 52 125-68v-7`} fill="none" stroke={stroke} strokeWidth={strokeWidth} />
          {value === 'encapsulant' && <polygon points={plane(y + 86)} fill={item.fill} fillOpacity=".32" stroke={stroke} strokeWidth={strokeWidth} />}
          {value === 'cells' && <g stroke="#aac6d4" strokeWidth=".8">
            {Array.from({ length: 9 }, (_, n) => <path key={n} d={`M${panelPoint((n + 1) / 10, 0, y)}L${panelPoint((n + 1) / 10, 1, y)}`} />)}
            {Array.from({ length: 5 }, (_, n) => <path key={n} d={`M${panelPoint(0, (n + 1) / 6, y)}L${panelPoint(1, (n + 1) / 6, y)}`} />)}
          </g>}
          {value === 'frame' && <polygon points={[panelPoint(.047, .065, y), panelPoint(.953, .065, y),
            panelPoint(.953, .935, y), panelPoint(.047, .935, y)].join(' ')} fill="none" stroke={stroke} strokeWidth={strokeWidth} />}
          <path d={`M${panelPoint(1, 0, y)}h53`} stroke={stroke} strokeDasharray="2 4" />
          <circle cx="594" cy={y + 52} r={active ? 4 : 2} fill={stroke} />
        </>
      )}
    </g>
  )
}

export function PanelAnatomy() {
  const figureTitle = useId()
  const [selected, setSelected] = useState<Layer>('cells')
  const layer = layers.find(item => item.value === selected) ?? layers[2]
  return <div className="anatomy-grid">
    <svg className="panel-anatomy" viewBox="0 0 640 450" role="img" aria-labelledby={figureTitle}>
      <title id={figureTitle}>{`Exploded solar module, with the ${layer.label.toLowerCase()} highlighted`}</title>
      <rect width="640" height="450" fill="#10161b" />
      <path d="M81 140v262m332-199v198M206 65v272m332-227v262M24 420h590" fill="none" stroke="#66727d" strokeDasharray="3 7" />
      {[...layers].reverse().map(item => <LayerDrawing item={item} key={item.value} active={selected === item.value} onSelect={setSelected} />)}
    </svg>
    <div className="anatomy-controls">
      <Choices label="Module layer" value={selected} onChange={setSelected}
        options={layers.map(({ value, label }) => ({ value, label }))} />
      <div className="anatomy-detail" aria-live="polite">
        <h3>{layer.label}</h3>
        <p>{layer.detail}</p>
      </div>
    </div>
  </div>
}
