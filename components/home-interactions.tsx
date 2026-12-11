'use client'

import { useEffect, useRef, useState } from 'react'
import { Choices, RangeField, Timeline } from '@/components/controls'
import { ChartFrame, DataTable } from '@/components/charts/frame'
import { LinePlot } from '@/components/charts/plots'
import { WorldMap, Rankings } from '@/components/charts/world-map'
import { MetricReadout } from '@/components/editorial'
import { number, rupees, yearRange } from '@/lib/data'
import type { GrowthData, Point, WorldMapData } from '@/lib/data'
import { rooftop, rooftopDefaults } from '@/lib/solar'
import { useLocalData } from '@/lib/use-local-data'
import { RooftopArt } from '@/components/studio/rooftop-art'

function valueAt(points: Point[], year: number) { return points.find(point => point[0] === year)?.[1] ?? null }

export function Rise({ capacity }: { capacity: Point[] }) {
  const [year, setYear] = useState(capacity[capacity.length - 1][0])
  const [scale, setScale] = useState<'linear' | 'log'>('linear')
  return (
    <ChartFrame title="Global installed PV capacity" unit="Grid-connected · GW" sources={['capacity']}
      actions={<Choices label="Capacity chart scale" value={scale} onChange={setScale}
        options={[{ value: 'linear', label: 'Linear' }, { value: 'log', label: 'Log' }]} />}
      note="Year-end capacity.">
      <div className="scene-value"><strong>{number(valueAt(capacity, year), 1)}</strong><span className="mono"> GW in {year}</span></div>
      <LinePlot lines={[{ name: 'Global capacity', points: capacity }]} unit="GW"
        scale={scale} selectedYear={year} fill zero label="World solar photovoltaic capacity over time" height={296} />
      <Timeline minimum={capacity[0][0]} maximum={capacity[capacity.length - 1][0]} year={year} onYear={setYear} />
      <DataTable caption="Annual grid-connected solar PV capacity" columns={['Year', 'Capacity (GW)']}
        rows={capacity.map(([rowYear, value]) => [rowYear, number(value, 4)])} />
    </ChartFrame>
  )
}

export function Fall({ capacity, prices }: { capacity: Point[]; prices: Point[] }) {
  const first = Math.max(capacity[0][0], prices[0][0])
  const last = Math.min(capacity[capacity.length - 1][0], prices[prices.length - 1][0])
  const [year, setYear] = useState(last)
  const visiblePrices = prices.filter(point => point[0] >= first && point[0] <= last)
  const visibleCapacity = capacity.filter(point => point[0] >= first && point[0] <= last)
  return (
    <div className="fall-exhibit">
      <Timeline minimum={first} maximum={last} year={year} onYear={setYear} label="Shared year" />
      <div className="utility-grid">
        <ChartFrame title="Module price" unit="Constant 2025 USD/W" sources={['module']}
          note="From 2010 the series uses European benchmarks.">
          <div className="scene-value"><strong>${number(valueAt(prices, year), 3)}</strong><span className="mono"> / W</span></div>
          <LinePlot lines={[{ name: 'Module price', points: visiblePrices }]} unit="USD/W" selectedYear={year}
            label="Historical module price from 2000, with the selected year highlighted" inverse height={200} />
        </ChartFrame>
        <ChartFrame title="Global PV capacity" unit="Grid-connected · GW" sources={['capacity']}>
          <div className="scene-value"><strong>{number(valueAt(capacity, year), 1)}</strong><span className="mono"> GW</span></div>
          <LinePlot lines={[{ name: 'Capacity', points: visibleCapacity }]} unit="GW" selectedYear={year}
            label="Global PV capacity from 2000, with the selected year highlighted" inverse height={200} />
        </ChartFrame>
      </div>
      <DataTable caption="Overlapping years for module prices and grid-connected PV capacity"
        columns={['Year', 'Module price (2025 USD/W)', 'Global capacity (GW)']}
        rows={visibleCapacity.map(([rowYear, value]) => [rowYear, number(valueAt(prices, rowYear), 4), number(value, 3)])} />
    </div>
  )
}

export function HomeWorld() {
  const region = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const [activeYear, setYear] = useState<number | null>(null)
  const [selected, setSelected] = useState(['IND'])
  const growth = useLocalData<GrowthData>('/data/growth.json', near)
  const geography = useLocalData<WorldMapData>('/data/world-map.json', near)
  useEffect(() => {
    if (!region.current) return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setNear(true); observer.disconnect() }
    }, { rootMargin: '320px' })
    observer.observe(region.current)
    return () => observer.disconnect()
  }, [])
  const range = growth.data ? yearRange(growth.data, 'capacity') : null
  const year = activeYear ?? range?.[1] ?? 0
  const select = (id: string) => setSelected(selected.includes(id) ? [] : [id])
  return (
    <div ref={region} className="home-world">
      {growth.error || geography.error
        ? <div className="tool-panel" role="alert">The map preview could not be loaded. <button type="button" className="quiet-button"
          onClick={() => { growth.retry(); geography.retry() }}>Retry</button></div>
        : growth.data && geography.data && range
          ? <>
            <div className="map-grid">
              <ChartFrame title="Installed PV capacity by country" unit="Grid-connected · GW" sources={['capacity', 'geography']}>
                <WorldMap data={growth.data} geography={geography.data} year={year} metric="capacity"
                  selected={selected} onSelect={select} />
              </ChartFrame>
              <Rankings data={growth.data} year={year} metric="capacity" selected={selected} onSelect={select} limit={6} />
            </div>
            <Timeline minimum={range[0]} maximum={range[1]} year={year} onYear={setYear} label="Map year" />
          </>
          : <div className="chart-loading" aria-live="polite">Loading the country map…</div>}
    </div>
  )
}

export function RooftopPreview() {
  const [capacity, setCapacity] = useState(rooftopDefaults.capacity)
  const estimate = rooftop({ ...rooftopDefaults, capacity })
  return (
    <div className="home-rooftop-grid">
      <RooftopArt capacity={capacity} compact />
      <div className="home-rooftop-controls">
        <RangeField label="Rooftop system capacity" min={1} max={20} step={.5} value={capacity}
          display={`${number(capacity)} kW`} onChange={setCapacity} />
        <div className="readout-grid">
          <MetricReadout label="Annual generation"><span data-testid="preview-kwh">{number(estimate.annual, 0)}</span> <small>kWh</small></MetricReadout>
          <MetricReadout label="Annual savings">{rupees(estimate.savings)}</MetricReadout>
        </div>
        <p>Illustrative assumptions include five peak sun hours per day, 80% performance ratio and INR tariffs. Adjust all inputs in the Studio.</p>
      </div>
    </div>
  )
}
