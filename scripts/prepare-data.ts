import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises'
import { promisify } from 'node:util'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { geoArea, geoEqualEarth, geoPath } from 'd3-geo'
import { XMLParser } from 'fast-xml-parser'
import { strFromU8, unzipSync } from 'fflate'
import type { Feature, FeatureCollection, Geometry } from 'geojson'
import Papa from 'papaparse'
import { z } from 'zod'
import { WORLD, csvText, metrics, netChange, wattsPerPerson, yearRange } from '../lib/data'
import type { CostData, GrowthData, GrowthRow, Manifest, Point, SourceId } from '../lib/data'
import { sourceConfig } from '../lib/sources'
import { stateCategories, type IndiaStateData, type StateCapacity, type StateCategory } from '../lib/india'

const run = promisify(execFile)
const refresh = process.argv.includes('--refresh')
const retrieved = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
const outputDir = 'public/data'
const generationCutoff = 2024
const rowYear = z.coerce.number().int().gte(1900).lte(2200)
const nonNegative = z.coerce.number().finite().nonnegative()
const countryCode = /^[A-Z]{3}$/
const aliases: Record<string, string> = { OWID_KOS: 'XKX', KOS: 'XKX' }
type Row = Record<string, string>

const owidMetadata = {
  capacity: {
    file: 'data/raw/irena-pv-capacity.metadata.json',
    url: 'https://ourworldindata.org/grapher/solar-pv-cumulative-capacity.metadata.json?v=1&csvType=full',
    column: 'Solar photovoltaic capacity (on-grid) (GW)',
    unit: 'gigawatts',
  },
  module: {
    file: '.data-cache/owid-module-prices.metadata.json',
    url: 'https://ourworldindata.org/grapher/solar-pv-prices.metadata.json?v=1&csvType=full',
    column: 'Solar photovoltaic module price',
    unit: 'constant 2025 US$ per watt',
  },
}
type OwIdSource = keyof typeof owidMetadata

async function importFile(file: string, url: string): Promise<Buffer> {
  if (refresh) {
    const { stdout } = await run('curl', ['-fLsS', '--retry', '2', '--connect-timeout', '10', '--max-time', '90', url],
      { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 })
    return stdout
  }
  try {
    return await readFile(file)
  } catch {
    throw new Error(`Missing ${file}. Run npm run data:refresh to acquire the snapshots.`)
  }
}

function checksum(bytes: Buffer) {
  return createHash('sha256').update(bytes).digest('hex')
}

function parseCSV(data: string, columns: string[]) {
  const parsed = Papa.parse<Row>(data, { header: true, skipEmptyLines: 'greedy' })
  if (parsed.errors.length) throw new Error(JSON.stringify(parsed.errors.slice(0, 3)))
  for (const column of columns) {
    if (!parsed.meta.fields?.includes(column)) throw new Error(`Missing CSV column ${column}`)
  }
  return parsed.data
}

function observation(value: string | undefined) {
  return value == null || value.trim() === '' ? null : nonNegative.parse(value)
}

export function setOnce(target: Map<string, number>, key: string, value: number | null) {
  if (value === null) return
  if (target.has(key)) throw new Error(`Duplicate observation ${key}`)
  target.set(key, value)
}

function ownCode(raw: string, name: string) {
  if (name === 'World') return WORLD
  return aliases[raw] ?? (countryCode.test(raw) ? raw : null)
}

function extractCosts(bytes: Uint8Array) {
  // XLSX stores the published values as typed cells. Resolve sheets via relationship IDs.
  const files = unzipSync(bytes)
  function xml(path: string) {
    if (!files[path]) throw new Error(`Missing workbook part ${path}`)
    return strFromU8(files[path])
  }
  const parser = new XMLParser({
    ignoreAttributes: false,
    parseTagValue: false,
    isArray: (tag) => ['sheet', 'Relationship', 'si', 'row', 'c', 'r'].includes(tag),
  })
  const workbook = parser.parse(xml('xl/workbook.xml')).workbook.sheets.sheet as {
    '@_name': string; '@_r:id': string
  }[]
  const links = parser.parse(xml('xl/_rels/workbook.xml.rels')).Relationships.Relationship as {
    '@_Id': string; '@_Target': string
  }[]
  const strings = (parser.parse(xml('xl/sharedStrings.xml')).sst.si as
    { t?: string; r?: { t?: string }[] }[]).map(item => item.t ?? item.r?.map(run => run.t ?? '').join('') ?? '')
  function sheet(name: string) {
    const id = workbook.find(item => item['@_name'].trim() === name)?.['@_r:id']
    const path = links.find(item => item['@_Id'] === id)?.['@_Target']
    if (!path) throw new Error(`Worksheet ${name} is missing`)
    const cells = parser.parse(xml(path.startsWith('/') ? path.slice(1) : `xl/${path}`)).worksheet.sheetData.row as {
      c?: { '@_r': string; '@_t'?: string; v?: string }[]
    }[]
    return cells.map(row => Object.fromEntries((row.c ?? []).flatMap(cell => {
      if (cell.v == null || cell.v === '') return []
      const column = cell['@_r'].replace(/[0-9]/g, '')
      return [[column, cell['@_t'] === 's' ? strings[Number(cell.v)] : cell.v]]
    })))
  }
  function readSeries(sheetRows: Record<string, string>[], label: string, unit: string): Point[] {
    if (!sheetRows.some(row => Object.values(row).some(value => value.includes(unit)))) {
      throw new Error(`Workbook unit changed for ${label}`)
    }
    const header = sheetRows.find(row => row.C === '2010' && Number(row.D) === 2011)
    const data = sheetRows.find(row => row.B?.trim().toLowerCase() === label.toLowerCase())
    if (!header || !data) throw new Error(`Missing series ${label}`)
    return Object.entries(header).filter(([, cell]) => /^20\d{2}$/.test(cell))
      .map(([column, year]) => [rowYear.parse(year), observation(data[column])])
  }
  const installed = readSeries(sheet('Fig 3.1'), 'Weighted average', '2025 USD/kW')
  const lcoeSheet = sheet('Fig S.2')
  return {
    installed,
    lcoe: Object.fromEntries(['Solar PV', 'Onshore wind', 'Offshore wind'].map(technology =>
      [technology, readSeries(lcoeSheet, technology === 'Solar PV' ? 'Solar photovoltaic' : technology, '2025 USD/MWh')])),
  }
}

function prepareMap(bytes: Uint8Array) {
  const original = z.object({ type: z.literal('FeatureCollection'), features: z.array(z.unknown()).min(100) })
    .parse(JSON.parse(strFromU8(bytes))) as FeatureCollection<Geometry, Record<string, string>>
  const features = original.features.filter(feature => feature.properties.ADM0_A3 !== 'ATA').map(feature => {
    if (geoArea(feature) <= Math.PI * 2) return feature
    const geometry = feature.geometry
    const reversed = geometry.type === 'Polygon'
      ? { ...geometry, coordinates: geometry.coordinates.map(ring => ring.toReversed()) }
      : geometry.type === 'MultiPolygon'
        ? { ...geometry, coordinates: geometry.coordinates.map(polygon => polygon.map(ring => ring.toReversed())) }
        : geometry
    return { ...feature, geometry: reversed } satisfies Feature<Geometry, Record<string, string>>
  })
  const projection = geoEqualEarth().fitExtent([[12, 12], [988, 487]], { type: 'FeatureCollection', features })
  const path = geoPath(projection).digits(1)
  return {
    paths: features.map(feature => {
      const properties = feature.properties
      const id = [properties.ISO_A3, properties.ISO_A3_EH, properties.ADM0_A3]
        .map(code => ownCode(code ?? '', properties.NAME))
        .find(code => code !== null)
      return { id: id ?? properties.ADM0_A3, name: properties.NAME, d: path(feature) ?? '' }
    }),
  }
}

function readIndiaStates(bytes: Uint8Array): IndiaStateData {
  const parsed = z.object({
    meta_data: z.object({ totalRecords: z.number().int(), totalPages: z.literal(1) }),
    data: z.array(z.object({
      type_of_renewable_energy: z.literal('Solar Power'),
      year: z.literal(2026),
      month: z.literal('October'),
      state: z.string().min(1),
      category: z.string(),
      value: z.string(),
    })),
  }).parse(JSON.parse(strFromU8(bytes)))
  if (parsed.data.length !== parsed.meta_data.totalRecords) throw new Error('Incomplete MNRE state release')
  const categories = Object.entries(stateCategories) as [StateCategory, typeof stateCategories[StateCategory]][]
  const groups = new Map<string, StateCapacity>()
  const seen = new Set<string>()
  for (const row of parsed.data) {
    const category = categories.find(([, info]) => info.source === row.category.trim())?.[0]
    if (!category) throw new Error(`Unexpected solar category: ${row.category}`)
    const name = row.state === 'the dadra and nagar haveli and daman and diu' ? 'Dadra and Nagar Haveli and Daman and Diu' : row.state
    const id = name.toLowerCase().replaceAll(' ', '-')
    const key = `${id}/${category}`
    if (seen.has(key)) throw new Error(`Duplicate MNRE observation: ${key}`)
    seen.add(key)
    const area = groups.get(id) ?? { id, name, mw: { total: null, ground: null, rooftop: null, hybrid: null, offgrid: null } }
    area.mw[category] = observation(row.value)
    groups.set(id, area)
  }
  const national = groups.get('all-india')
  const unallocated = groups.get('others') ?? null
  const states = Array.from(groups.values()).filter(area => area !== national && area !== unallocated)
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
  if (!national || states.length !== 36) throw new Error('MNRE state release is missing expected areas')
  return { asOf: '2026-10-31', national, unallocated, states }
}

async function main() {
  const ids = Object.keys(sourceConfig) as SourceId[]
  const [results, companions] = await Promise.all([
    Promise.all(ids.map(async id => [id, await importFile(sourceConfig[id].file, sourceConfig[id].downloadUrl)] as const)),
    Promise.all(Object.entries(owidMetadata).map(async ([id, info]) => {
      const bytes = await importFile(info.file, info.url)
      const parsed = z.object({ columns: z.record(z.string(), z.object({ unit: z.string(), lastUpdated: z.string() })) })
        .parse(JSON.parse(strFromU8(bytes)))
      if (parsed.columns[info.column]?.unit !== info.unit) throw new Error(`OWID definition or units changed for ${id}`)
      return [id, { bytes, released: parsed.columns[info.column].lastUpdated }] as const
    })),
  ])
  const files = Object.fromEntries(results) as Record<SourceId, Buffer>
  const metadata = Object.fromEntries(companions) as Record<OwIdSource, { bytes: Buffer; released: string }>
  const previous = refresh ? null : await readFile(`${outputDir}/manifest.json`, 'utf8').then(value => JSON.parse(value) as Manifest, () => null)
  const sha256 = (id: SourceId) => checksum(files[id])
  for (const source of previous?.sources ?? []) {
    if (sha256(source.id) !== source.sha256) throw new Error(`Snapshot checksum mismatch for ${source.id}; review changed source before refreshing.`)
    if (source.metadata && checksum(metadata[source.id as OwIdSource].bytes) !== source.metadata.sha256) {
      throw new Error(`Metadata checksum mismatch for ${source.id}`)
    }
  }

  const entities = new Map([[WORLD, 'World']])
  const capacity = new Map<string, number>()
  const generation = new Map<string, number>()
  const share = new Map<string, number>()
  for (const row of parseCSV(strFromU8(files.capacity), ['Entity', 'Code', 'Year', 'Solar photovoltaic'])) {
    const id = ownCode(row.Code, row.Entity)
    if (!id) continue
    const year = rowYear.parse(row.Year)
    entities.set(id, row.Entity)
    setOnce(capacity, `${id}/${year}`, observation(row['Solar photovoltaic']))
  }

  for (const row of parseCSV(strFromU8(files.generation), [
    'Area', 'ISO 3 code', 'Year', 'Area type', 'Electricity source', 'Generation (TWh)', 'Share of generation (%)',
  ])) {
    if (row['Electricity source'] !== 'Solar' || (row['Area type'] !== 'Country or economy' && row.Area !== 'World')) continue
    const id = ownCode(row['ISO 3 code'], row.Area)
    const year = rowYear.parse(row.Year)
    if (!id || year > generationCutoff) continue
    if (!entities.has(id)) entities.set(id, row.Area)
    setOnce(generation, `${id}/${year}`, observation(row['Generation (TWh)']))
    const percentage = observation(row['Share of generation (%)'])
    if (percentage !== null) z.number().max(100).parse(percentage)
    setOnce(share, `${id}/${year}`, percentage)
  }

  const populationFiles = unzipSync(files.population)
  const populationFile = Object.keys(populationFiles).find(file => /^API_.*\.csv$/.test(file))
  if (!populationFile) throw new Error('World Bank population archive is missing its data CSV')
  const populationLines = strFromU8(populationFiles[populationFile]).split(/\r?\n/)
  const populationRelease = Papa.parse<string[]>(populationLines[2]).data[0]?.[1] ?? ''
  const headerIndex = populationLines.findIndex(line => line.includes('Country Code'))
  if (headerIndex < 0) throw new Error('World Bank data is missing its header')
  const population = new Map<string, number>()
  for (const row of parseCSV(populationLines.slice(headerIndex).join('\n'), ['Country Code', 'Indicator Code', '2000'])) {
    const id = row['Country Code'] === 'WLD' ? WORLD : ownCode(row['Country Code'], row['Country Name'])
    if (!id || !entities.has(id) || row['Indicator Code'] !== 'SP.POP.TOTL') continue
    for (const [year, value] of Object.entries(row)) {
      if (/^20\d{2}$/.test(year)) setOnce(population, `${id}/${year}`, observation(value))
    }
  }

  const rows: GrowthData['rows'] = {}
  const years = Array.from(new Set([...capacity.keys(), ...generation.keys(), ...share.keys()]
    .map(key => Number(key.split('/')[1])))).sort((a, b) => a - b)
  for (const id of entities.keys()) {
    for (const year of years) {
      const key = `${id}/${year}`
      const cap = capacity.get(key) ?? null
      const row: GrowthRow = [
        cap, netChange(cap, capacity.get(`${id}/${year - 1}`) ?? null),
        generation.get(key) ?? null, share.get(key) ?? null, wattsPerPerson(cap, population.get(key) ?? null),
      ]
      if (row.some(value => value !== null)) (rows[id] ??= {})[year] = row
    }
  }
  const growth = {
    entities: Array.from(entities, ([id, name]) => ({ id, name }))
      .filter(entity => rows[entity.id])
      .sort((a, b) => a.name.localeCompare(b.name, 'en')),
    rows,
  } satisfies GrowthData
  if (growth.entities.length < 150 || !rows[WORLD]) throw new Error('Growth snapshots lost expected entity coverage')

  const modulePrices = new Map<string, number>()
  for (const row of parseCSV(strFromU8(files.module), ['Entity', 'Year', 'Solar PV module cost'])) {
    if (row.Entity === 'World') setOnce(modulePrices, String(rowYear.parse(row.Year)), observation(row['Solar PV module cost']))
  }
  const moduleSeries: Point[] = Array.from(modulePrices, ([year, value]) => [Number(year), value])
  moduleSeries.sort((a, b) => a[0] - b[0])
  const costs: CostData = { module: moduleSeries, ...extractCosts(files.costs) }
  if (costs.module.length < 35 || costs.installed.length < 10 || !costs.lcoe['Solar PV']?.at(-1)?.[1]) {
    throw new Error('Cost snapshots lost expected coverage')
  }
  const geography = prepareMap(files.geography)
  const india = readIndiaStates(files.india)
  const span = ([start, end]: [number, number]) => `${start}–${end}`
  const coverage: Record<SourceId, string> = {
    capacity: span(yearRange(growth, 'capacity')),
    generation: span(yearRange(growth, 'generation')),
    population: span(yearRange(growth, 'perCapita')),
    module: span([moduleSeries[0][0], moduleSeries[moduleSeries.length - 1][0]]),
    costs: span([costs.installed[0][0], costs.installed[costs.installed.length - 1][0]]),
    geography: `${geography.paths.length} mapped areas`,
    india: `31 October 2026 · ${india.states.length} states and union territories`,
  }
  const manifest: Manifest = {
    retrieved: previous?.retrieved ?? retrieved,
    sources: ids.map(id => {
      const { file, ...source } = sourceConfig[id]
      const companion = Object.hasOwn(owidMetadata, id) ? metadata[id as OwIdSource] : null
      return {
        ...source, id, coverage: coverage[id], retrieved: previous?.retrieved ?? retrieved, sha256: sha256(id),
        released: companion ? `${source.released} · OWID updated ${companion.released}`
          : id === 'population' && populationRelease ? `WDI · ${populationRelease}` : source.released,
        snapshot: file.startsWith('data/raw/') ? file : null,
        ...(companion ? { metadata: { url: owidMetadata[id as OwIdSource].url, sha256: checksum(companion.bytes) } } : {}),
      }
    }),
  }

  const growthCSV = [['Metric', 'Year', 'Entity code', 'Entity', 'Unit', 'Value'], ...growth.entities.flatMap(entity =>
    Object.entries(rows[entity.id]).flatMap(([year, values]) => Object.entries(metrics).flatMap(([metric, info]) => {
      const value = values[info.column]
      return value === null ? [] : [[metric, Number(year), entity.id, entity.name, info.unit, value]]
    })),
  )]
  const costCSV = [
    ['Metric', 'Technology', 'Year', 'Unit', 'Currency basis', 'Value'],
    ...costs.module.map(([year, value]) => ['Module price', 'Solar PV', year, 'USD/W', '2025 USD', value]),
    ...costs.installed.map(([year, value]) => ['Installed cost', 'Solar PV', year, 'USD/kW', '2025 USD', value]),
    ...Object.entries(costs.lcoe).flatMap(([name, points]) => points.map(([year, value]) => ['LCOE', name, year, 'USD/MWh', '2025 USD', value])),
  ]
  await mkdir(outputDir, { recursive: true })
  const outputs: Record<string, string> = {
    'growth.json': JSON.stringify(growth),
    'world-map.json': JSON.stringify(geography),
    'india-states.json': JSON.stringify(india),
    'india-state-solar.csv': csvText([
      ['As of', 'Area', 'Category', 'Unit', 'Value'],
      ...[india.national, ...india.states, ...(india.unallocated ? [india.unallocated] : [])].flatMap(area =>
        Object.entries(stateCategories).map(([id, category]) => [india.asOf, area.name, category.label, 'MW', area.mw[id as StateCategory]])),
    ]),
    'costs.json': JSON.stringify(costs),
    'manifest.json': JSON.stringify(manifest, null, 2) + '\n',
    'solar-growth.csv': csvText(growthCSV),
    'solar-costs.csv': csvText(costCSV),
  }
  const writes = Object.entries(outputs).map(([filename, contents]) => [`${outputDir}/${filename}`, contents] as const)
  const snapshots = refresh
    ? [...results.map(([id, bytes]) => [sourceConfig[id].file, bytes] as const),
      ...companions.map(([id, companion]) => [owidMetadata[id as OwIdSource].file, companion.bytes] as const)]
    : []
  const staged = [...snapshots, ...writes]
  await Promise.all(staged.map(async ([file, contents]) => {
    await mkdir(dirname(file), { recursive: true })
    await writeFile(`${file}.next`, contents)
  }))
  for (const [file] of staged) await rename(`${file}.next`, file)
  console.log(`Validated ${growth.entities.length} entities, ${geography.paths.length} map shapes and ${ids.length} source snapshots.`)
  console.log(Object.entries(coverage).map(([source, range]) => `${source}: ${range}`).join('\n'))
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) await main()
