'use client'

import { RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Choices, NumberField, RangeField } from '@/components/controls'
import { ChartFrame, DataTable } from '@/components/charts/frame'
import { LinePlot } from '@/components/charts/plots'
import { MetricReadout } from '@/components/editorial'
import { number, rupees } from '@/lib/data'
import type { Point } from '@/lib/data'
import { learning, learningFields, rooftop } from '@/lib/solar'
import { useStudio } from '@/lib/studio-store'
import { RooftopArt } from './rooftop-art'

export function LearningStudio() {
  const input = useStudio(state => state.curve)
  const change = useStudio(state => state.updateCurve)
  const reset = useStudio(state => state.resetCurve)
  const [scale, setScale] = useState<'linear' | 'log'>('linear')
  const result = learning(input)
  const line: Point[] = Array.from({ length: input.doublings + 1 }, (_, doublings) =>
    [doublings, learning({ ...input, doublings }).modeledPrice])
  return (
    <section id="learning-curve" className="studio-experiment" aria-labelledby="learning-title">
      <header className="experiment-head">
        <div><p className="eyebrow"><i />Technology cost</p><h2 id="learning-title">The learning curve</h2>
          <p>Choose how much the module price falls whenever cumulative capacity doubles.</p></div>
        <button type="button" className="quiet-button" onClick={() => { reset(); setScale('linear') }}><RotateCcw size={15} aria-hidden />Reset learning curve</button>
      </header>
      <div className="experiment-grid priority-grid">
        <div className="readout-grid studio-primary-values" aria-live="polite">
          <MetricReadout label="Modeled module price" detail="USD/W"><span data-testid="learning-price">${number(result.modeledPrice, 5)}</span></MetricReadout>
          <MetricReadout label="Capacity multiplier" detail={`${number(result.capacity, 2)} GW cumulative`}>{number(result.multiplier, 0)}×</MetricReadout>
          <MetricReadout label="Price reduction" detail={`From ${number(input.price, 2)} USD/W`}>{number(result.reduction * 100, 1)}%</MetricReadout>
        </div>
        <div className="experiment-inputs">
          <div className="preset-list" aria-label="Learning rate presets">
            {[10, 20, 30].map(rate => <button type="button" key={rate} className="chip" aria-pressed={input.rate === rate}
              onClick={() => change({ rate })}>{rate}% rate</button>)}
          </div>
          <NumberField label="Starting module price" unit="USD/W" value={input.price} onChange={price => change({ price })}
            min={learningFields.price.min} max={learningFields.price.max} step={.01} />
          <NumberField label="Starting cumulative capacity" unit="GW" value={input.capacity}
            onChange={capacity => change({ capacity })} min={learningFields.capacity.min} max={learningFields.capacity.max} step={.1} />
          <RangeField label="Learning rate" value={input.rate} min={5} max={40} step={1} display={`${input.rate}%`}
            onChange={rate => change({ rate })} />
          <RangeField label="Capacity doublings" value={input.doublings} min={0} max={12} step={1}
            onChange={doublings => change({ doublings })} />
        </div>
        <div className="experiment-results">
          <ChartFrame title="Modeled price at each doubling" unit="USD/W"
            actions={<Choices label="Modeled price scale" value={scale} onChange={setScale}
              options={[{ value: 'linear', label: 'Linear' }, { value: 'log', label: 'Log' }]} />}
            note="Illustrative Wright’s Law model. A fixed learning rate is a scenario assumption.">
            <LinePlot label="Modeled module price by cumulative capacity in gigawatts" lines={[{ name: 'Modeled price', points: line }]}
              inverse unit="USD/W" xLabel="Cumulative capacity (GW)" selectedYear={input.doublings}
              tick={doublings => number(input.capacity * 2 ** doublings, 1)} scale={scale} height={246} />
            <DataTable caption="Modeled price by cumulative capacity" columns={['Doublings', 'Capacity (GW)', 'Price (USD/W)']}
              rows={line.map(([doublings, price]) => [doublings, number(input.capacity * 2 ** doublings, 2), number(price, 5)])} />
          </ChartFrame>
        </div>
      </div>
    </section>
  )
}

export function RooftopStudio() {
  const input = useStudio(state => state.roof)
  const change = useStudio(state => state.updateRoof)
  const reset = useStudio(state => state.resetRoof)
  const stats = rooftop(input)
  const cashflow: Point[] = Array.from({ length: 26 }, (_, year) => [year, year * stats.savings - stats.net])
  return (
    <section id="rooftop" className="studio-experiment" aria-labelledby="rooftop-title">
      <header className="experiment-head">
        <div><p className="eyebrow"><i />Household energy</p><h2 id="rooftop-title">Rooftop solar economics</h2>
          <p>Adjust the system size, sunlight and the value of electricity used at home or exported to the grid.</p></div>
        <button className="quiet-button" type="button" onClick={reset}><RotateCcw size={15} aria-hidden />Reset rooftop</button>
      </header>
      <div className="experiment-grid priority-grid">
        <div className="readout-grid rooftop-readouts studio-primary-values" aria-live="polite">
          <MetricReadout label="Annual generation" detail={`${number(stats.monthly, 0)} kWh average per month`}>
            <span data-testid="roof-generation">{number(stats.annual, 0)}</span> <small>kWh</small>
          </MetricReadout>
          <MetricReadout label="Annual savings" detail={`${number(stats.selfConsumed, 0)} kWh used at home`}>
            <span data-testid="roof-savings">{rupees(stats.savings)}</span>
          </MetricReadout>
          <MetricReadout label="Simple payback" detail={stats.payback === null ? 'Annual savings are zero' : stats.net === 0 ? 'No net upfront cost' : 'With the current assumptions'}>
            <span data-testid="roof-payback">{stats.payback === null ? 'No payback' : number(stats.payback, 2)}</span>
            {stats.payback !== null && <small> yrs</small>}
          </MetricReadout>
        </div>
        <div className="experiment-inputs">
          <RangeField label="System capacity" value={input.capacity} min={1} max={20} step={.5}
            display={`${number(input.capacity)} kW`} onChange={capacity => change({ capacity })} />
          <RangeField label="Peak sun hours per day" value={input.sun} min={2} max={7} step={.1}
            display={`${number(input.sun)} h`} onChange={sun => change({ sun })} />
          <RangeField label="Performance ratio" value={input.ratio} min={.60} max={.90} step={.01}
            display={`${number(input.ratio * 100, 0)}%`} onChange={ratio => change({ ratio })} />
          <NumberField label="Installation cost per kW" unit="₹/kW" value={input.installedPerKW}
            max={2_000_000} step={500} onChange={installedPerKW => change({ installedPerKW })} />
          <NumberField label="Retail electricity tariff" unit="₹/kWh" value={input.retailTariff}
            max={100} step={.1} onChange={retailTariff => change({ retailTariff })} />
          <RangeField label="Self-consumption" value={input.selfConsumption} min={0} max={100} step={1}
            display={`${input.selfConsumption}%`} onChange={selfConsumption => change({ selfConsumption })} />
          <NumberField label="Export tariff" unit="₹/kWh" value={input.exportTariff} max={100}
            step={.1} onChange={exportTariff => change({ exportTariff })} />
          <NumberField label="One-time subsidy" unit="₹" value={input.subsidy} max={40_000_000}
            step={500} onChange={subsidy => change({ subsidy })} />
          <p className="source-note">All prices and subsidies are editable assumptions for this INR example.</p>
        </div>
        <div className="experiment-results roof-results">
          <RooftopArt capacity={input.capacity} />
          <dl className="cost-breakdown">
            <div><dt>Gross upfront</dt><dd>{rupees(stats.gross)}</dd></div>
            <div><dt>Net upfront</dt><dd data-testid="roof-net">{rupees(stats.net)}</dd></div>
            <div><dt>Annual exports</dt><dd>{number(stats.exported, 0)} kWh</dd></div>
          </dl>
          <ChartFrame title="Cumulative net savings" unit="INR · years 0–25"
            note={stats.payback !== null && stats.payback > 25 ? 'Simple payback falls beyond the 25-year chart horizon.' :
              'At year zero, net savings equal the negative of the net upfront cost.'}>
            <LinePlot label="Cumulative undiscounted savings after upfront cost in rupees" unit="₹" xLabel="Years since installation"
              lines={[{ name: 'Net savings', points: cashflow }]} inverse height={235} />
            <DataTable caption="Annual cumulative net savings" columns={['Year', 'Net savings (INR)']}
              rows={cashflow.map(([year, value]) => [year, value === null ? 'No data' : rupees(value)])} />
          </ChartFrame>
        </div>
      </div>
      <p className="studio-note">Simple payback assumes constant generation and tariffs. It excludes financing, maintenance, equipment replacement and degradation.</p>
    </section>
  )
}

export function StudioModels() {
  useEffect(() => { void useStudio.persist.rehydrate() }, [])
  return <><RooftopStudio /><LearningStudio /></>
}
