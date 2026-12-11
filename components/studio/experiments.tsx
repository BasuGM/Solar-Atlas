'use client'

import { Pause, Play, RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NumberField, RangeField } from '@/components/controls'
import { ChartFrame, DataTable, Legend } from '@/components/charts/frame'
import { LinePlot } from '@/components/charts/plots'
import { MetricReadout } from '@/components/editorial'
import { number, type Point } from '@/lib/data'
import { dayOutput, scaleArray } from '@/lib/solar'

const daytimeColor = '#ffc700'
const demandColor = '#a6c3dc'
const steps = 96

function clock(step: number) {
  return `${String(Math.floor(step / 4)).padStart(2, '0')}:${String(step % 4 * 15).padStart(2, '0')}`
}

function demand(hour: number) {
  return .22 + .33 * Math.exp(-((hour - 8) ** 2) / 5) + .5 * Math.exp(-((hour - 19) ** 2) / 8)
}

function SolarDayArt({ hour, clouds }: { hour: number; clouds: number }) {
  const day = hour >= 6 && hour <= 18
  const fraction = Math.min(1, Math.max(0, (hour - 6) / 12))
  const x = 70 + 500 * fraction
  const y = 181 - 139 * Math.sin(Math.PI * fraction)
  return (
    <div className="roof-art day-art">
      <svg viewBox="0 0 640 232" role="img" aria-label={`Diagram of the sun ${day ? 'above' : 'below'} the horizon`}>
        <rect width="640" height="232" fill={day ? '#172332' : '#0c1119'} />
        <path d="M35 182h570M70 29v171M320 29v171M570 29v171" stroke="#68767e" strokeDasharray="2 6" />
        <path d="M70 181C188-8 452-8 570 181" stroke="#b6a566" strokeWidth="1.3" strokeDasharray="2 5" fill="none" />
        {day ? <g>
          <circle cx={x} cy={y} r="34" fill="none" stroke="#e9cb72" strokeOpacity=".35" />
          <circle cx={x} cy={y} r="28" fill="#ffc700" fillOpacity={1 - clouds / 190} />
        </g> : <path d="M550 44a13 13 0 1 0 15 16 13 13 0 0 1-15-16Z" fill="#a9c2db" />}
        {day && clouds > 0 && <g opacity={clouds / 100} fill="#c5d0da">
          <path d="M105 107a17 17 0 0 1 29-12 20 20 0 0 1 37 9 12 12 0 0 1 3 23h-69a10 10 0 0 1 0-20Z" />
          <path d="M367 71a14 14 0 0 1 24-10 17 17 0 0 1 31 8 10 10 0 0 1 2 19h-57a8 8 0 0 1 0-17Z" />
        </g>}
        <path d="M0 195 54 177 105 190 171 175 221 183 299 167 335 180 427 190 477 168 521 189 592 173 640 190v42H0Z" fill="#151a1d" />
        <path d="m282 171 58 0 19 29h-95z" fill="#274662" stroke="#bbcbd5" />
        <path d="M293 172l-8 28m24-28-2 28m17-28 4 28m-53-20h71m-77 10h83m-41 10v13m-13 0h26"
          fill="none" stroke="#a7b9c6" strokeWidth="1" />
      </svg>
      <span className="mono roof-caption">{day ? 'Daylight' : 'Night'} · synthetic example</span>
    </div>
  )
}

export function DayStudio() {
  const [time, setTime] = useState(48)
  const [clouds, setClouds] = useState(0)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      if (time < steps - 1) setTime(time + 1)
      else setPlaying(false)
    }, 110)
    return () => window.clearTimeout(timer)
  }, [playing, time])
  const hourly: Point[] = Array.from({ length: steps }, (_, quarter) => [quarter, dayOutput(quarter / 4, clouds)])
  const household: Point[] = Array.from({ length: steps }, (_, quarter) => [quarter, demand(quarter / 4)])
  const solarNow = hourly[time][1] ?? 0
  const demandNow = household[time][1] ?? 0
  return (
    <section id="daily-solar" className="studio-experiment" aria-labelledby="day-title">
      <header className="experiment-head">
        <div><p className="eyebrow"><i />Generation and demand</p><h2 id="day-title">24 hours of solar</h2>
          <p>Compare output from an illustrative 1 kW array with a synthetic household’s electricity demand.</p></div>
        <button type="button" className="quiet-button" onClick={() => { setPlaying(false); setTime(48); setClouds(0) }}>
          <RotateCcw size={15} aria-hidden />Reset daily model
        </button>
      </header>
      <div className="experiment-grid">
        <div className="experiment-inputs">
          <button type="button" className="quiet-button" onClick={() => {
            if (!playing && time >= steps - 1) setTime(0)
            setPlaying(!playing)
          }}>{playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
            {playing ? 'Pause day playback' : 'Play day'}
          </button>
          <RangeField label="Time of day" min={0} max={steps - 1} step={1} value={time} display={clock(time)}
            onChange={hour => { setPlaying(false); setTime(hour) }} />
          <RangeField label="Cloud cover" min={0} max={100} step={5} value={clouds} display={`${clouds}%`} onChange={setClouds} />
          <p className="source-note">Daylight runs from 06:00 to 18:00. The sun follows an illustrative arc and increasing cloud cover lowers the output.</p>
        </div>
        <div className="experiment-results">
          <SolarDayArt hour={time / 4} clouds={clouds} />
          <div className="readout-grid">
            <MetricReadout label="Solar output" detail={clock(time)}><span data-testid="daily-output">{number(solarNow, 2)}</span> <small>kW</small></MetricReadout>
            <MetricReadout label="Synthetic household demand" detail={clock(time)}>{number(demandNow, 2)} <small>kW</small></MetricReadout>
          </div>
          <ChartFrame title="Supply and demand across one day" unit="Illustrative power · kW"
            note="Synthetic profiles. This example assumes a fixed day length and a simplified response to clouds.">
            <Legend items={[{ name: 'Solar output', color: daytimeColor }, { name: 'Household demand', color: demandColor, dashed: true }]} />
            <LinePlot label="Illustrative solar output and synthetic household demand over 24 hours"
              lines={[{ name: 'Solar output', points: hourly, color: daytimeColor },
                { name: 'Household demand', points: household, color: demandColor, dashed: true }]}
              inverse unit="kW" xLabel="Hour" height={230} selectedYear={time} tick={clock} zero />
            <DataTable caption="Synthetic power values at 15-minute intervals" columns={['Time', 'Solar output (kW)', 'Demand (kW)']}
              rows={hourly.map(([quarter, output]) => [clock(quarter), number(output, 3), number(household[quarter][1], 3)])} />
          </ChartFrame>
        </div>
      </div>
    </section>
  )
}

const defaults = { generationGWh: 100, moduleW: 550, sunHours: 5, ratio: .8, efficiency: .22 }

function ScaleArt({ panels }: { panels: number }) {
  const rows = Math.min(8, Math.max(2, Math.round(Math.log10(panels) * 1.24)))
  const columns = 10
  const grid = Array.from({ length: rows * columns }, (_, index) => ({ row: Math.floor(index / columns), column: index % columns }))
  return (
    <div className="roof-art scale-art">
      <svg viewBox="0 0 650 284" role="img" aria-label="Perspective diagram of a solar array, shown schematically">
        <rect width="650" height="284" fill="#0d151c" />
        <circle cx="513" cy="101" r="54" fill="#ffc700" />
        <path d="M0 157h650M0 104h650M0 52h650M130 0v284M260 0v284M390 0v284M520 0v284"
          stroke="#52606b" strokeWidth=".65" strokeDasharray="2 6" />
        {grid.map(({ row, column }) => (
          <g key={`${row}-${column}`} transform={`translate(${122 + 39 * column - 10 * row} ${94 + 19 * row + 3 * column})`}>
            <path d="M0 15h40l-7-5H5Z" fill="#091015" />
            <path d="M4 0h36l-7 12H-3Z" fill="#345773" stroke="#8ba7bc" strokeWidth=".7" />
            <path d="M16 0 9 12M28 0l-7 12M1 6h35" stroke="#7998ae" strokeWidth=".5" />
          </g>
        ))}
      </svg>
      <span className="mono roof-caption">Array footprint · diagrammatic</span>
    </div>
  )
}

export function ScaleStudio() {
  const [input, setInput] = useState(defaults)
  const result = scaleArray(input)
  return (
    <section id="solar-at-scale" className="studio-experiment" aria-labelledby="scale-title">
      <header className="experiment-head">
        <div><p className="eyebrow"><i />Array sizing</p><h2 id="scale-title">Solar at scale</h2>
          <p>Set an annual generation target and estimate the array size, number of modules and their combined surface area.</p></div>
        <button type="button" className="quiet-button" onClick={() => setInput(defaults)}><RotateCcw size={15} aria-hidden />Reset array</button>
      </header>
      <div className="experiment-grid">
        <div className="experiment-inputs">
          <NumberField label="Target annual generation" min={.01} max={1000} step={.1} value={input.generationGWh} unit="GWh/year"
            onChange={generationGWh => setInput({ ...input, generationGWh })} />
          <RangeField label="Module power" min={200} max={750} step={10} value={input.moduleW} display={`${input.moduleW} W`}
            onChange={moduleW => setInput({ ...input, moduleW })} />
          <RangeField label="Array peak sun hours" min={2} max={7} step={.1} value={input.sunHours}
            display={`${number(input.sunHours)} h/day`} onChange={sunHours => setInput({ ...input, sunHours })} />
          <RangeField label="Array performance ratio" min={.60} max={.90} step={.01} value={input.ratio}
            display={`${number(input.ratio * 100, 0)}%`} onChange={ratio => setInput({ ...input, ratio })} />
          <RangeField label="Module efficiency" min={.12} max={.28} step={.01} value={input.efficiency}
            display={`${number(input.efficiency * 100, 0)}%`} onChange={efficiency => setInput({ ...input, efficiency })} />
        </div>
        <div className="experiment-results">
          <ScaleArt panels={result.panels} />
          <div className="readout-grid rooftop-readouts">
            <MetricReadout label="Required rated capacity" detail={`${number(result.installedKW / 1000, 3)} MW after rounding to whole modules`}>
              {number(result.capacityKW / 1000, 2)} <small>MW</small>
            </MetricReadout>
            <MetricReadout label="Modules"><span data-testid="scale-panels">{number(result.panels, 0)}</span></MetricReadout>
            <MetricReadout label="Approximate module area" detail="Total surface area of the modules">
              {number(result.moduleArea, 0)} <small>m²</small>
            </MetricReadout>
          </div>
          <p className="studio-note">Module area uses rated output at 1,000 W/m² and the selected module efficiency.
            A solar farm also needs space for row spacing, access, electrical equipment and setbacks.</p>
        </div>
      </div>
    </section>
  )
}
