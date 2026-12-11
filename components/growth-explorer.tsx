'use client'

import { Search, X, RotateCcw } from 'lucide-react'
import { useId, useMemo, useState, useSyncExternalStore } from 'react'
import { Choices, DownloadButton, Timeline } from '@/components/controls'
import { ChartFrame, DataTable, Legend } from '@/components/charts/frame'
import { LinePlot } from '@/components/charts/plots'
import { Rankings, WorldMap } from '@/components/charts/world-map'
import { formatValue, getSeries, makeIndex, metrics, positiveBaseline, ranked, valueFor, WORLD, yearRange } from '@/lib/data'
import type { GrowthData, Metric, WorldMapData } from '@/lib/data'
import { type GrowthFilters, growthSearch, parseGrowthFilters } from '@/lib/growth-filters'
import { useLocalData } from '@/lib/use-local-data'

const colors = ['#244a73', '#936700', '#007f78', '#7653a6', '#58646b']
const presets = [{ id: 'IND', name: 'India' }, { id: 'CHN', name: 'China' }, { id: 'USA', name: 'United States' }, { id: 'DEU', name: 'Germany' }]
const explanations: Record<Metric, string> = {
  capacity: 'Grid-connected solar photovoltaic capacity at year end.',
  net: 'Change in grid-connected PV capacity since the preceding calendar year. Negative values can reflect closures or data revisions.',
  generation: 'Annual solar electricity generation as defined by Ember. Coverage ends in 2024 for this observed series.',
  share: 'Ember’s solar generation as a share of total electricity generation. Coverage ends in 2024 for this observed series.',
  perCapita: 'Grid-connected PV capacity divided by the World Bank’s midyear population estimate for the same year.',
}

function subscribe(callback: () => void) {
  window.addEventListener('popstate', callback)
  window.addEventListener('solaratlas:filters', callback)
  return () => {
    window.removeEventListener('popstate', callback)
    window.removeEventListener('solaratlas:filters', callback)
  }
}

function readSearch() { return window.location.search }
function serverSearch() { return '' }

function updateUrl(filters?: GrowthFilters) {
  const query = filters ? `?${growthSearch(filters)}` : ''
  window.history.replaceState(window.history.state, '', `${window.location.pathname}${query}${window.location.hash}`)
  window.dispatchEvent(new Event('solaratlas:filters'))
}

function GrowthControls({ data, geography }: { data: GrowthData; geography: WorldMapData }) {
  const metricId = useId()
  const search = useSyncExternalStore(subscribe, readSearch, serverSearch)
  const filters = useMemo(() => parseGrowthFilters(search, data), [data, search])
  const { metric, year, countries, scale, view } = filters
  const range = useMemo(() => yearRange(data, metric), [data, metric])
  const [keyword, setKeyword] = useState('')
  const [feedback, setFeedback] = useState('')
  const rawLines = useMemo(() => [WORLD, ...countries].map((id, index) => ({
    id,
    name: data.entities.find(entity => entity.id === id)?.name ?? id,
    points: getSeries(data, id, metric, range),
    color: colors[index], dashed: index > 0 && index % 2 === 1,
  })), [countries, data, metric, range])
  const baseline = useMemo(() => positiveBaseline(rawLines.map(line => line.points)), [rawLines])
  const indexed = view === 'indexed' && baseline !== null
  const lines = useMemo(() => indexed ? rawLines.map(line => ({ ...line, points: makeIndex(line.points, baseline) })) : rawLines,
    [baseline, indexed, rawLines])
  const logAvailable = metric !== 'net' && lines.some(line => line.points.filter(point => (point[1] ?? 0) > 0).length > 1)
  const effectiveScale = logAvailable ? scale : 'linear'
  const options = useMemo(() => keyword.trim() ? data.entities.filter(entity =>
    entity.id !== WORLD && `${entity.name} ${entity.id}`.toLowerCase().includes(keyword.trim().toLowerCase())).slice(0, 12) : [],
    [data.entities, keyword])
  const yearRanking = useMemo(() => ranked(data, year, metric), [data, year, metric])
  const matching = useMemo(() => [WORLD, ...countries].map(id => ({
    id, name: data.entities.find(entity => entity.id === id)?.name ?? id, value: valueFor(data, id, year, metric),
  })), [countries, data, metric, year])

  function change(patch: Partial<GrowthFilters>) { updateUrl({ ...filters, ...patch }) }
  function select(id: string) {
    if (!data.entities.some(entity => entity.id === id)) return
    if (countries.includes(id)) {
      change({ countries: countries.filter(country => country !== id) })
      setFeedback('')
      return
    }
    if (countries.length === 4) {
      setFeedback('Four countries are selected. Remove one before adding another.')
      return
    }
    change({ countries: [...countries, id] })
    setKeyword('')
    setFeedback('')
  }
  const unit = indexed ? 'Index' : metrics[metric].unit
  const trendRows = lines[0].points.map(([rowYear], index) => [
    rowYear, ...lines.map(line => formatValue(line.points[index][1], unit)),
  ])
  const onYear = (updated: number) => change({ year: updated })

  return (
    <div className="explorer">
      <section className="tool-panel growth-controls" aria-label="Growth explorer controls">
        <div className="tool-row">
          <div className="select-label"><label htmlFor={metricId} className="mono">Metric</label>
            <select id={metricId} value={metric} onChange={event => {
              const next = event.target.value as Metric
              const [first, last] = yearRange(data, next)
              change({ metric: next, year: Math.min(last, Math.max(year, first)), scale: next === 'net' ? 'linear' : scale })
            }}>
              {Object.entries(metrics).map(([value, info]) => <option key={value} value={value}>{info.label}</option>)}
            </select>
          </div>
          <div className="tool-buttons">
            <button type="button" className="quiet-button" onClick={() => change({ year: range[1] })}>Latest year</button>
            <button type="button" className="quiet-button" onClick={() => { updateUrl(); setKeyword(''); setFeedback('') }}>
              <RotateCcw size={15} aria-hidden />Reset filters
            </button>
          </div>
        </div>
        <p className="metric-explanation">{explanations[metric]} <span className="mono">{range[0]}–{range[1]} · {metrics[metric].unit}</span></p>
        <Timeline key={metric} minimum={range[0]} maximum={range[1]} year={year} onYear={onYear}
          description="Changes the map, ranking, comparison readout and trend cursor." />
      </section>

      <section className="map-grid" aria-label="Map and ranking">
        <ChartFrame title="Solar around the world" unit={metrics[metric].unit} sources={[...metrics[metric].sources, 'geography']}
          note="Map and ranking show reported values for the selected year. The color scale stays fixed while the year changes.">
          <WorldMap data={data} geography={geography} year={year} metric={metric} selected={countries} onSelect={select} />
        </ChartFrame>
        <Rankings data={data} metric={metric} year={year} selected={countries} onSelect={select} />
      </section>

      <section className="compare-panel" aria-labelledby="compare-heading">
        <div className="chart-head"><div><h2 id="compare-heading">Compare countries</h2><p>World plus up to four countries or economies.</p></div></div>
        <div className="compare-controls">
          <div className="search-block">
            <label className="search-field">
              <Search size={17} aria-hidden /><span className="visually-hidden">Search countries</span>
              <input value={keyword} onChange={event => setKeyword(event.target.value)} placeholder="Search country or code"
                onKeyDown={event => {
                  if (event.key === 'Escape') setKeyword('')
                  if (event.key === 'Enter' && options[0]) { event.preventDefault(); select(options[0].id) }
                }} />
            </label>
            {keyword.trim() && <div className="search-results" aria-label="Country search results">
              {options.length ? options.map(entity => <button type="button" key={entity.id} onClick={() => select(entity.id)}>
                <span>{entity.name}</span><span className="mono">{entity.id}{countries.includes(entity.id) ? ' · Selected' : ''}</span>
              </button>) : <p>No countries match.</p>}
            </div>}
          </div>
          <div className="preset-list" aria-label="Country presets">
            {presets.filter(preset => data.entities.some(entity => entity.id === preset.id)).map(preset => (
              <button type="button" key={preset.id} onClick={() => select(preset.id)} aria-pressed={countries.includes(preset.id)} className="chip">
                {preset.name}
              </button>
            ))}
          </div>
        </div>
        <div className="selected-countries" aria-label="Countries in comparison">
          <span className="selected-world">World</span>
          {matching.slice(1).map(entry => (
            <button className="chip selected-chip" type="button" key={entry.id} onClick={() => select(entry.id)} aria-label={`Remove ${entry.name}`}>
              {entry.name}<X size={14} aria-hidden />
            </button>
          ))}
          <span className="mono selection-count">{countries.length}/4 countries</span>
        </div>
        <p role="status" className={feedback ? 'feedback' : 'visually-hidden'}>{feedback}</p>
        <dl className="year-values" aria-label={`Comparison in ${year}`}>
          {matching.map(entry => <div key={entry.id}><dt>{entry.name} · {year}</dt><dd>{formatValue(entry.value, metrics[metric].unit)}</dd></div>)}
        </dl>
        <ChartFrame title="Trends over time" className="comparison-chart" unit={indexed ? `${baseline} = 100` : unit} sources={metrics[metric].sources}
          actions={<>
            <Choices label="Trend view" value={indexed ? 'indexed' : 'absolute'} onChange={value => change({ view: value })}
              options={[{ value: 'absolute', label: 'Absolute' }, { value: 'indexed', label: 'Indexed', disabled: baseline === null }]} />
            <Choices label="Trend scale" value={effectiveScale} onChange={value => change({ scale: value })}
              options={[{ value: 'linear', label: 'Linear' }, { value: 'log', label: 'Log', disabled: !logAvailable }]} />
          </>}
          note={effectiveScale === 'log' ? 'Nonpositive observations are omitted on the log scale.' : 'Unreported values appear as gaps.'}>
          {baseline === null && <p className="chart-description">An indexed view needs a year with positive observations for every selected series.</p>}
          <Legend items={lines} />
          <LinePlot lines={lines} unit={unit} scale={effectiveScale} selectedYear={year} label={`${metrics[metric].label} trend, ${range[0]} to ${range[1]}`} />
          <DataTable title="View comparison trend data" caption={`Annual comparison · ${unit}`}
            columns={['Year', ...lines.map(line => line.name)]} rows={trendRows} />
        </ChartFrame>
      </section>

      <section className="export-panel" aria-label="Current year table and export">
        <div className="chart-head">
          <div><h2>{year} data</h2><p>World and {yearRanking.length} reporting countries or economies.</p></div>
          <DownloadButton filename={`solaratlas-${metric}-${year}.csv`} rows={() => [
            ['Metric', 'Year', 'Entity code', 'Entity', 'Unit', 'Value'],
            ...[matching[0], ...yearRanking].map(entry => [metric, year, entry.id, entry.name, metrics[metric].unit, entry.value]),
          ]} />
        </div>
        <DataTable title={`View all ${year} observations`} caption={`${metrics[metric].label} · ${year}`}
          columns={['Area', 'Code', metrics[metric].unit]}
          rows={[matching[0], ...yearRanking].map(entry => [entry.name, entry.id, formatValue(entry.value, metrics[metric].unit)])} />
      </section>
    </div>
  )
}

export function GrowthExplorer() {
  const growth = useLocalData<GrowthData>('/data/growth.json')
  const geography = useLocalData<WorldMapData>('/data/world-map.json')
  if (growth.error || geography.error) {
    return <div className="tool-panel" role="alert"><p>The local growth snapshots could not be loaded.</p>
      <button className="quiet-button" type="button" onClick={() => { growth.retry(); geography.retry() }}>Retry</button></div>
  }
  if (!growth.data || !geography.data) return <p className="chart-loading" role="status">Loading the growth explorer…</p>
  return <GrowthControls data={growth.data} geography={geography.data} />
}
