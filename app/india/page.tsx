import type { Metadata } from 'next'
import { Action, MetricReadout, PageIntro, SourceNote } from '@/components/editorial'
import { IndiaStates } from '@/components/india-states'
import { type IndiaStateData } from '@/lib/india'
import indiaStates from '@/public/data/india-states.json'
import { IndiaTrends } from '@/components/india-trends'
import { getSeries, number, type GrowthData } from '@/lib/data'
import growth from '@/public/data/growth.json'

export const metadata: Metadata = { title: 'Solar in India' }

export default function IndiaPage() {
  const data = growth as unknown as GrowthData
  const series = {
    capacity: getSeries(data, 'IND', 'capacity'),
    generation: getSeries(data, 'IND', 'generation'),
    share: getSeries(data, 'IND', 'share'),
  }
  const latestCapacity = series.capacity.findLast(([, value]) => value !== null)
  const latestGeneration = series.generation.findLast(([, value]) => value !== null)
  const latestShare = series.share.findLast(([, value]) => value !== null)
  return <>
    <PageIntro eyebrow="Solar in India" title="India’s solar buildout"
      summary="Follow India’s grid-connected photovoltaic capacity and see how solar contributes to electricity generation." />
    <div className="shell page-content india-page">
      <div className="headline-grid">
        <article><MetricReadout label="Installed PV capacity" detail={`Grid-connected · ${latestCapacity?.[0]}`}>{number(latestCapacity?.[1], 1)} <small>GW</small></MetricReadout>
          <SourceNote sources={['capacity']} /></article>
        <article><MetricReadout label="Solar generation" detail={latestGeneration?.[0]}>{number(latestGeneration?.[1], 1)} <small>TWh</small></MetricReadout>
          <SourceNote sources={['generation']} /></article>
        <article><MetricReadout label="Solar share of electricity" detail={latestShare?.[0]}>{number(latestShare?.[1], 1)}<small>%</small></MetricReadout>
          <SourceNote sources={['generation']} /></article>
      </div>
      <IndiaTrends series={series} />
      <IndiaStates snapshot={indiaStates as IndiaStateData} />
      <div className="scene-link"><Action href="/growth/?countries=IND,CHN,USA,DEU">Compare India in Growth</Action></div>
      <aside className="next-panel"><div><h2>Bring the numbers down to one roof</h2>
        <p>Estimate generation, bill savings and payback with editable INR inputs.</p></div>
        <Action href="/studio/#rooftop" tone="sun">Open rooftop calculator</Action></aside>
    </div>
  </>
}
