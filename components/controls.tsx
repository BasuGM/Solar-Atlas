'use client'

import { Download, Pause, Play } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { csvText } from '@/lib/data'

export function Choices<T extends string>({ label, value, onChange, options }: {
  label: string; value: T; onChange: (value: T) => void
  options: readonly { value: T; label: string; disabled?: boolean }[]
}) {
  const name = useId()
  return (
    <fieldset className="choices">
      <legend className="visually-hidden">{label}</legend>
      {options.map(option => (
        <label key={option.value}>
          <input type="radio" name={name} value={option.value} checked={option.value === value}
            onChange={() => onChange(option.value)} disabled={option.disabled} />
          <span>{option.label}</span>
        </label>
      ))}
    </fieldset>
  )
}

export function Timeline({ minimum, maximum, year, onYear, label = 'Year', description }: {
  minimum: number; maximum: number; year: number; onYear: (year: number) => void; label?: string; description?: string
}) {
  const [playing, setPlaying] = useState(false)
  const id = useId()
  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      if (year < maximum) onYear(year + 1)
      else setPlaying(false)
    }, 475)
    return () => window.clearTimeout(timer)
  }, [maximum, onYear, playing, year])
  function toggle() {
    if (!playing && year === maximum) onYear(minimum)
    setPlaying(!playing)
  }
  return (
    <div className="timeline">
      <button type="button" className="play-button" onClick={toggle} aria-label={playing ? `Pause ${label.toLowerCase()} playback` : `Play ${label.toLowerCase()} timeline`}
        disabled={minimum === maximum}>
        {playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}
      </button>
      <label className="timeline-track" htmlFor={id}>
        <span className="timeline-label"><span className="mono">{label}</span><output htmlFor={id}>{year}</output></span>
        <input id={id} type="range" aria-label={label} min={minimum} max={maximum} step={1} value={year}
          onChange={event => { setPlaying(false); onYear(Number(event.target.value)) }}
          aria-describedby={description ? `${id}-caption` : undefined} />
        <span className="timeline-limits mono" aria-hidden><span>{minimum}</span><span>{maximum}</span></span>
      </label>
      {description && <span id={`${id}-caption`} className="visually-hidden">{description}</span>}
    </div>
  )
}

export function DownloadButton({ filename, rows, children = 'Download CSV' }: {
  filename: string; rows: () => (string | number | null)[][]; children?: React.ReactNode
}) {
  function download() {
    const url = URL.createObjectURL(new Blob([csvText(rows())], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <button type="button" className="quiet-button" onClick={download}><Download size={15} aria-hidden />{children}</button>
}

export function RangeField({ label, value, min, max, step, onChange, display, description }: {
  label: string; value: number; min: number; max: number; step: number; onChange: (n: number) => void
  display?: string; description?: string
}) {
  const id = useId()
  return (
    <label className="range-field" htmlFor={id}>
      <span className="range-label"><span>{label}</span><output htmlFor={id}>{display ?? value}</output></span>
      <input id={id} type="range" aria-label={label} value={value} min={min} max={max} step={step}
        aria-valuetext={display} aria-describedby={description ? `${id}-note` : undefined}
        onChange={event => onChange(Number(event.target.value))} />
      {description && <small id={`${id}-note`}>{description}</small>}
    </label>
  )
}

export function NumberField({ label, value, min = 0, max, step = 1, unit, onChange }: {
  label: string; value: number; min?: number; max: number; step?: number; unit: string; onChange: (n: number) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <label className="number-field">
      <span>{label}</span>
      <span className="number-input">
        <input type="number" aria-label={label} value={draft ?? value} min={min} max={max} step={step}
          onChange={event => {
            const next = event.target.value
            setDraft(next)
            const numeric = Number(next)
            if (next.trim() && Number.isFinite(numeric) && numeric >= min && numeric <= max) onChange(numeric)
          }}
          onBlur={() => {
            if (draft != null && draft.trim() && Number.isFinite(Number(draft))) {
              onChange(Math.min(max, Math.max(min, Number(draft))))
            }
            setDraft(null)
          }} />
        <span aria-hidden>{unit}</span>
      </span>
    </label>
  )
}
