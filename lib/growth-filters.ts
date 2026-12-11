import { metrics, WORLD, yearRange } from './data'
import type { GrowthData, Metric } from './data'

export type GrowthFilters = {
  metric: Metric
  year: number
  countries: string[]
  scale: 'linear' | 'log'
  view: 'absolute' | 'indexed'
}

export function parseGrowthFilters(search: string, data: GrowthData): GrowthFilters {
  const params = new URLSearchParams(search)
  const metricParam = params.get('metric')
  const metric: Metric = metricParam && Object.hasOwn(metrics, metricParam) ? metricParam as Metric : 'capacity'
  const [first, last] = yearRange(data, metric)
  const requested = Number(params.get('year') ?? last)
  const year = Number.isInteger(requested) ? Math.min(last, Math.max(first, requested)) : last
  const available = new Set(data.entities.map(entity => entity.id))
  const countries = Array.from(new Set((params.get('countries') ?? 'IND').split(',')
    .map(id => id.toUpperCase()).filter(id => id !== WORLD && available.has(id)))).slice(0, 4)
  return {
    metric, year, countries,
    scale: metric !== 'net' && params.get('scale') === 'log' ? 'log' : 'linear',
    view: params.get('view') === 'indexed' ? 'indexed' : 'absolute',
  }
}

export function growthSearch(filters: GrowthFilters) {
  return new URLSearchParams({
    metric: filters.metric, year: String(filters.year), countries: filters.countries.join(','),
    scale: filters.scale, view: filters.view,
  }).toString()
}
