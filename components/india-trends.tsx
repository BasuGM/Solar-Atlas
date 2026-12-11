'use client'

import { useState } from 'react'
import { Choices, Timeline } from '@/components/controls'
import { ChartFrame, DataTable } from '@/components/charts/frame'
import { LinePlot } from '@/components/charts/plots'
import { MetricReadout } from '@/components/editorial'
import { formatValue, metrics, type Point } from '@/lib/data'

type IndiaMetric = 'capacity' | 'generation' | 'share'

export function IndiaTrends({ series }: { series: Record<IndiaMetric, Point[]> }) {
  const [metric, setMetric] = useState<IndiaMetric>('capacity')
  const [selectedYear, setYear] = useState<number | null>(null)
  const points = series[metric]
  const year = selectedYear ?? points[points.length - 1][0]
  const value = points.find(([when]) => when === year)?.[1] ?? null
  const info = metrics[metric]
  return <ChartFrame title="India over time" unit={info.unit} sources={info.sources}
    actions={<Choices label="India metric" value={metric} onChange={value => { setYear(null); setMetric(value) }}
      options={[{ value: 'capacity', label: 'Capacity' }, { value: 'generation', label: 'Generation' }, { value: 'share', label: 'Share' }]} />}
    note={metric === 'capacity' ? 'Grid-connected PV capacity at calendar year end.' : 'Ember’s observed annual solar series through 2024.'}>
    <MetricReadout label={`${info.label} · ${year}`}><span data-testid="india-trend-value">{formatValue(value, info.unit)}</span></MetricReadout>
    <LinePlot label={`India’s ${info.label.toLowerCase()} from ${points[0][0]} to ${points[points.length - 1][0]}`}
      lines={[{ name: info.label, points }]} unit={info.unit} selectedYear={year} zero fill />
    <Timeline key={metric} minimum={points[0][0]} maximum={points[points.length - 1][0]} year={year}
      label="India calendar year" onYear={setYear} />
    <DataTable caption={`India · ${info.label}`} columns={['Year', info.unit]}
      rows={points.map(([when, amount]) => [when, formatValue(amount, info.unit)])} />
  </ChartFrame>
}
