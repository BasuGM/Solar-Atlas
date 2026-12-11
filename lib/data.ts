export const WORLD = 'WORLD'

export const metrics = {
  capacity: { label: 'Installed PV capacity', short: 'Capacity', unit: 'GW', column: 0, sources: ['capacity'] },
  net: { label: 'Net capacity change', short: 'Net change', unit: 'GW', column: 1, sources: ['capacity'] },
  generation: { label: 'Solar electricity generation', short: 'Generation', unit: 'TWh', column: 2, sources: ['generation'] },
  share: { label: 'Solar share of electricity', short: 'Electricity share', unit: '%', column: 3, sources: ['generation'] },
  perCapita: { label: 'Installed PV capacity per person', short: 'Capacity per person', unit: 'W/person', column: 4, sources: ['capacity', 'population'] },
} as const

export type Metric = keyof typeof metrics
export type GrowthRow = [number | null, number | null, number | null, number | null, number | null]
export type Entity = { id: string; name: string }
export type Point = [year: number, value: number | null]
export type GrowthData = { entities: Entity[]; rows: Record<string, Record<string, GrowthRow>> }
export type WorldMapData = { paths: { id: string; name: string; d: string }[] }
export type CostData = {
  module: Point[]
  installed: Point[]
  lcoe: Record<string, Point[]>
}
export type SourceId = 'capacity' | 'module' | 'costs' | 'generation' | 'population' | 'geography' | 'india'
export type Source = {
  id: SourceId
  name: string
  publisher: string
  url: string
  downloadUrl: string
  released: string
  retrieved: string
  coverage: string
  originalUnits: string
  currencyBasis: string | null
  transformation: string
  license: string
  licenseUrl: string
  sha256: string
  snapshot: string | null
  metadata?: { url: string; sha256: string }
}
export type Manifest = { retrieved: string; sources: Source[] }

export function valueFor(data: GrowthData, id: string, year: number, metric: Metric) {
  return data.rows[id]?.[year]?.[metrics[metric].column] ?? null
}

export function yearRange(data: GrowthData, metric: Metric): [number, number] {
  const years = Object.keys(data.rows[WORLD] ?? {}).map(Number)
    .filter(year => valueFor(data, WORLD, year, metric) !== null)
    .sort((a, b) => a - b)
  return [years[0] ?? 2000, years.at(-1) ?? 2000]
}

export function getSeries(data: GrowthData, id: string, metric: Metric, range = yearRange(data, metric)): Point[] {
  return Array.from({ length: range[1] - range[0] + 1 }, (_, index) => {
    const year = range[0] + index
    return [year, valueFor(data, id, year, metric)]
  })
}

export function ranked(data: GrowthData, year: number, metric: Metric) {
  return data.entities
    .filter(entity => entity.id !== WORLD)
    .flatMap(entity => {
      const value = valueFor(data, entity.id, year, metric)
      return value === null ? [] : [{ ...entity, value }]
    })
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))
}

export function positiveBaseline(series: Point[][]): number | null {
  return series[0]?.find(([year, value]) =>
    value !== null && value > 0 &&
    series.every(points => points.some(([candidate, other]) => candidate === year && other !== null && other > 0)),
  )?.[0] ?? null
}

export function makeIndex(points: Point[], baseYear: number): Point[] {
  const baseline = points.find(([year]) => year === baseYear)?.[1]
  return points.map(([year, value]) => [
    year, value === null || baseline == null || baseline <= 0 ? null : value / baseline * 100,
  ])
}

export function netChange(current: number | null, previousYear: number | null) {
  return current === null || previousYear === null ? null : current - previousYear
}

export function wattsPerPerson(gigawatts: number | null, people: number | null) {
  return gigawatts === null || people === null || people <= 0 ? null : gigawatts * 1e9 / people
}

export function decline(start: number | null, end: number | null) {
  return start === null || start <= 0 || end === null ? null : (1 - end / start) * 100
}

export function fitLearningCurve(price: Point[], capacity: Point[]) {
  const capacityByYear = new Map(capacity)
  const points = price.flatMap(([year, priceValue]) => {
    const size = capacityByYear.get(year)
    return priceValue !== null && priceValue > 0 && size != null && size > 0
      ? [{ year, capacity: size, price: priceValue }]
      : []
  }).sort((a, b) => a.year - b.year)
  if (points.length < 3) return null
  const samples = points.map(point => [Math.log(point.capacity), Math.log(point.price)] as const)
  const [meanX, meanY] = samples.reduce(([x, y], sample) => [x + sample[0], y + sample[1]], [0, 0])
    .map(total => total / samples.length)
  const variance = samples.reduce((sum, [x]) => sum + (x - meanX) ** 2, 0)
  if (variance === 0) return null
  const slope = samples.reduce((sum, [x, y]) => sum + (x - meanX) * (y - meanY), 0) / variance
  const intercept = meanY - slope * meanX
  return {
    points,
    rate: 1 - 2 ** slope,
    from: points[0].year,
    to: points[points.length - 1].year,
    // A log-spaced line represents the fit consistently on a logarithmic axis.
    line: [Math.min(...points.map(point => point.capacity)), Math.max(...points.map(point => point.capacity))]
      .map(size => [size, Math.exp(intercept + slope * Math.log(size))]),
  }
}

const numbers = new Map<number, Intl.NumberFormat>()

export function number(value: number | null | undefined, digits = 1) {
  if (value == null) return '—'
  const formatter = numbers.get(digits) ?? new Intl.NumberFormat('en-US', { maximumFractionDigits: digits })
  numbers.set(digits, formatter)
  return formatter.format(value)
}

export function formatValue(value: number | null, unit: string) {
  if (value === null) return 'No data'
  if (unit === '%') return `${number(value, 2)}%`
  return `${number(value, unit === 'USD/W' ? 3 : 2)} ${unit}`
}

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

export function rupees(value: number) {
  return inr.format(value)
}

export function csvText(rows: (number | string | null)[][]) {
  return rows.map(row => row.map(cell => {
    if (cell === null) return ''
    const text = String(cell)
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
  }).join(',')).join('\r\n') + '\r\n'
}
