'use client'

import { sitePath } from '@/lib/paths'
import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Choices, DownloadButton, RangeField } from '@/components/controls'
import { ChartFrame, DataTable, Legend } from '@/components/charts/frame'
import { LearningPlot, LinePlot } from '@/components/charts/plots'
import { MetricReadout } from '@/components/editorial'
import { decline, fitLearningCurve, makeIndex, number } from '@/lib/data'
import type { CostData, Point } from '@/lib/data'

const colors = ['#244a73', '#007f78', '#7653a6']
const costRows = (points: Point[]) => points.map(([year, value]) => [year, number(value, 3)])

export function CostExplorer({ data, worldCapacity }: { data: CostData; worldCapacity: Point[] }) {
  const minimum = data.module[0][0]
  const maximum = data.module[data.module.length - 1][0]
  const [start, setStart] = useState(minimum)
  const [end, setEnd] = useState(maximum)
  const [scale, setScale] = useState<'linear' | 'log'>('log')
  const [view, setView] = useState<'price' | 'indexed'>('price')
  const [compare, setCompare] = useState(false)
  const selected = data.module.filter(([year]) => year >= start && year <= end)
  const first = selected.find(([, price]) => price !== null)
  const last = selected.findLast(([, price]) => price !== null)
  const change = decline(first?.[1] ?? null, last?.[1] ?? null)
  const indexed = view === 'indexed' && first != null
  const plotted = indexed ? makeIndex(selected, first[0]) : selected
  const latestInstalled = data.installed.findLast(([, value]) => value !== null)
  const latestLcoe = data.lcoe['Solar PV'].findLast(([, value]) => value !== null)
  const lcoe = Object.entries(data.lcoe).filter(([name]) => compare || name === 'Solar PV')
    .map(([name, points], index) => ({ name, points, color: colors[index], dashed: index > 0 }))
  const fit = fitLearningCurve(data.module, worldCapacity)
  const decades = [1980, 1990, 2000, 2010, 2020].filter(decade => decade <= maximum && decade + 9 >= minimum)
  const period = first && last ? `${first[0]}–${last[0]}` : 'Selected range'

  function resetModule() {
    setStart(minimum); setEnd(maximum); setScale('log'); setView('price')
  }

  return (
    <div className="cost-explorer">
      <section className="cost-section" aria-label="Historical module prices">
        <div className="module-strip">
          <MetricReadout label="Starting observed price" detail={first?.[0]}>${number(first?.[1], 2)}</MetricReadout>
          <MetricReadout label="Ending observed price" detail={last?.[0]}>${number(last?.[1], 2)}</MetricReadout>
          <MetricReadout label={change !== null && change < 0 ? 'Price increase' : 'Price decline'} detail={period}>
            <span data-testid="module-change">{change === null ? '—' : `${number(Math.abs(change), 2)}%`}</span>
          </MetricReadout>
        </div>
        <ChartFrame title="The price of a solar module" unit={indexed ? `Index · ${first[0]} = 100` : 'Constant 2025 USD/W'}
          sources={['module']}
          description="Module price covers the photovoltaic module itself. The series uses European market benchmarks from 2010 onward."
          actions={<DownloadButton filename={`solaratlas-module-${start}-${end}.csv`} rows={() => [
            ['Year', 'Module price (2025 USD/W)', ...(indexed ? [`Index (${first[0]} = 100)`] : [])],
            ...selected.map(([year, price], index) => [year, price, ...(indexed ? [plotted[index][1]] : [])]),
          ]} />}
          note="OWID combines historical studies and IRENA-reported benchmarks. Benchmark changes can affect comparisons across years.">
          <div className="cost-toolbar">
            <div className="preset-list" aria-label="Module price periods">
              <button type="button" className="chip" aria-pressed={start === minimum && end === maximum}
                onClick={() => { setStart(minimum); setEnd(maximum) }}>All years</button>
              {decades.map(decade => <button type="button" className="chip" key={decade}
                aria-pressed={start === decade && end === Math.min(maximum, decade + 9)}
                onClick={() => { setStart(decade); setEnd(Math.min(maximum, decade + 9)) }}>{decade}s</button>)}
            </div>
            <button type="button" className="quiet-button" onClick={resetModule}><RotateCcw size={15} aria-hidden />Reset price view</button>
            <div className="cost-range">
              <RangeField label="First price year" min={minimum} max={maximum - 1} step={1} value={start}
                onChange={year => { setStart(year); if (year >= end) setEnd(year + 1) }} />
              <RangeField label="Last price year" min={minimum + 1} max={maximum} step={1} value={end}
                onChange={year => { setEnd(year); if (year <= start) setStart(year - 1) }} />
            </div>
            <div className="cost-switches">
              <Choices label="Module price view" value={view} onChange={setView}
                options={[{ value: 'price', label: 'USD/W' }, { value: 'indexed', label: 'Indexed' }]} />
              <Choices label="Module price scale" value={scale} onChange={setScale}
                options={[{ value: 'linear', label: 'Linear' }, { value: 'log', label: 'Log' }]} />
            </div>
          </div>
          <LinePlot lines={[{ name: 'Module price', points: plotted }]} unit={indexed ? 'Index' : 'USD/W'}
            label={`Historical module prices from ${start} to ${end}, ${scale} scale`} scale={scale} fill height={320} />
          <DataTable caption={`Module price · ${period}`} columns={['Year', indexed ? 'Index' : '2025 USD/W']}
            rows={costRows(plotted)} />
        </ChartFrame>
      </section>
      <section className="cost-section cost-utility" aria-label="Utility-scale solar project costs">
        <div className="chart-head"><div><h2>What it costs to build and generate</h2>
          <p>Global weighted averages for newly commissioned utility-scale projects. Both series are in constant 2025 US dollars.</p></div></div>
        <div className="utility-grid">
          <ChartFrame title="Total installed cost" unit="Constant 2025 USD/kW" sources={['costs']}
            description="The upfront cost of the complete installed utility-scale PV system per kW of capacity."
            note="IRENA renewable cost database · global weighted average.">
            {latestInstalled && <p className="chart-kpi"><strong>${number(latestInstalled[1], 0)}</strong> <span>{latestInstalled[0]} · USD/kW</span></p>}
            <LinePlot lines={[{ name: 'Installed cost', points: data.installed }]} unit="USD/kW"
              label="Global weighted-average installed cost for new utility-scale solar PV" height={235} zero />
            <DataTable caption="Total installed cost by year" columns={['Year', '2025 USD/kW']} rows={costRows(data.installed)} />
          </ChartFrame>
          <ChartFrame title="Levelised cost of electricity" unit="Constant 2025 USD/MWh" sources={['costs']}
            description="Discounted lifetime generation cost per MWh. IRENA applies technology-specific assumptions for project life and financing."
            actions={<label className="checkbox-control"><input type="checkbox" checked={compare}
              onChange={event => setCompare(event.target.checked)} />Compare wind</label>}
            note="Global weighted averages for new utility-scale projects.">
            {latestLcoe && <p className="chart-kpi"><strong>${number(latestLcoe[1], 0)}</strong> <span>{latestLcoe[0]} · USD/MWh</span></p>}
            <Legend items={lcoe} />
            <LinePlot lines={lcoe} unit="USD/MWh" label="Global weighted-average LCOE for new utility-scale generation" height={235} zero />
            <DataTable caption="Levelised cost of electricity" columns={['Year', ...lcoe.map(line => line.name)]}
              rows={lcoe[0].points.map(([year], index) => [year, ...lcoe.map(line => number(line.points[index]?.[1], 2))])} />
          </ChartFrame>
        </div>
        <a href={sitePath('/data/solar-costs.csv')} className="text-link" download>Download all cost series (CSV)</a>
      </section>
      <section className="cost-section" aria-label="Historical learning curve">
        <ChartFrame title="The historical learning curve" unit="Constant 2025 USD/W · logarithmic axes" sources={['capacity', 'module']}
          description="Each observation pairs the published module price with global grid-connected PV capacity in the same year."
          note="The fitted relationship describes this sample. Module price benchmarks change over time, and other factors can also affect prices.">
          {fit ? <>
            <div className="readout-grid fit-readouts">
              <MetricReadout label="Fitted learning rate" detail="Price decline per capacity doubling">{number(fit.rate * 100, 1)}%</MetricReadout>
              <MetricReadout label="Overlapping years" detail={`${fit.points.length} observations`}>{fit.from}–{fit.to}</MetricReadout>
            </div>
            <Legend items={[{ name: 'Observed year', color: colors[0] }, { name: 'Log-log fit', color: '#926700', dashed: true }]} />
            <LearningPlot fit={fit} />
            <DataTable caption="Historical observations used in the learning-curve fit"
              columns={['Year', 'Global PV capacity (GW)', 'Module price (2025 USD/W)']}
              rows={fit.points.map(point => [point.year, number(point.capacity, 3), number(point.price, 4)])} />
          </> : <p className="chart-description">There are too few overlapping positive observations for a fit.</p>}
        </ChartFrame>
      </section>
    </div>
  )
}
