'use client'

import { sitePath } from '@/lib/paths'
import { useId, useState } from 'react'
import { Download } from 'lucide-react'
import { Choices } from '@/components/controls'
import { DataTable } from '@/components/charts/frame'
import { MetricReadout, SourceNote } from '@/components/editorial'
import { formatValue, number } from '@/lib/data'
import { stateCategories, type IndiaStateData, type StateCategory } from '@/lib/india'

const options = Object.entries(stateCategories)
  .map(([value, info]) => ({ value: value as StateCategory, label: info.label }))

export function IndiaStates({ snapshot }: { snapshot: IndiaStateData }) {
  const stateId = useId()
  const [category, setCategory] = useState<StateCategory>('total')
  const [focused, setFocused] = useState('rajasthan')
  const selected = snapshot.states.find(state => state.id === focused) ?? snapshot.states[0]
  const title = stateCategories[category].label
  const rankings = snapshot.states.flatMap(state => state.mw[category] === null ? [] : [{ ...state, value: state.mw[category] }])
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))
  const largest = Math.max(rankings[0]?.value ?? 0, 1)
  const date = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', dateStyle: 'long' }).format(new Date(snapshot.asOf))
  return <section className="india-states" aria-labelledby="state-title">
    <div className="chart-head">
      <div><p className="eyebrow"><i />{date} · MNRE</p><h2 id="state-title">Compare states and union territories</h2>
        <p>Location-based installed solar capacity as of {date}, including off-grid capacity.</p></div>
      <a className="quiet-button" href={sitePath('/data/india-state-solar.csv')} download><Download size={15} aria-hidden />Download state CSV</a>
    </div>
    <Choices label="State solar category" value={category} onChange={setCategory} options={options} />
    <div className="india-states-grid">
      <div className="state-inspector">
        <div className="select-label">
          <label htmlFor={stateId} className="mono">Inspect a state or union territory</label>
          <select id={stateId} value={selected.id} onChange={event => setFocused(event.target.value)}>
            {snapshot.states.map(state => <option key={state.id} value={state.id}>{state.name}</option>)}
          </select>
        </div>
        <MetricReadout label={`${selected.name} · ${title}`} detail={date}>
          <span data-testid="state-capacity">{formatValue(selected.mw[category], 'MW')}</span>
        </MetricReadout>
        <MetricReadout label={`All India · ${title}`} detail="MNRE’s published national total">
          {formatValue(snapshot.national.mw[category], 'MW')}
        </MetricReadout>
      </div>
      <div className="rankings state-rankings">
        <div className="ranking-heading"><h3>Highest reported capacity</h3><span className="mono">{title} · MW</span></div>
        <ol>{rankings.slice(0, 7).map((state, index) => (
          <li key={state.id}><button type="button" aria-pressed={selected.id === state.id} onClick={() => setFocused(state.id)}
            aria-label={`Inspect ${state.name}, ${formatValue(state.value, 'MW')}`}>
            <span className="rank-position mono">{String(index + 1).padStart(2, '0')}</span>
            <span className="rank-copy"><span><strong>{state.name}</strong><span className="mono">{number(state.value, 2)}</span></span>
              <span className="rank-track"><i style={{ width: `${state.value / largest * 100}%` }} /></span>
            </span>
          </button></li>
        ))}</ol>
      </div>
    </div>
    <DataTable title="View all state and territory values" caption={`${title} · ${date}`}
      columns={['Area', 'Capacity (MW)']}
      rows={[snapshot.national, ...rankings, ...snapshot.states.filter(state => state.mw[category] === null),
        ...(snapshot.unallocated ? [snapshot.unallocated] : [])].map(state => [state.name, formatValue(state.mw[category], 'MW')])} />
    <SourceNote sources={['india']}>The monthly release groups ground-mounted, rooftop, hybrid and off-grid solar. The category definitions differ from the grid-connected annual series above.</SourceNote>
  </section>
}
