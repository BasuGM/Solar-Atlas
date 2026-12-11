import { describe, expect, it } from 'vitest'
import {
  csvText, decline, fitLearningCurve, getSeries, makeIndex, netChange, positiveBaseline, valueFor, wattsPerPerson, WORLD, yearRange,
} from '../lib/data'
import type { CostData, GrowthData } from '../lib/data'
import { growthSearch, parseGrowthFilters } from '../lib/growth-filters'
import growth from '../public/data/growth.json'
import costs from '../public/data/costs.json'
import manifest from '../public/data/manifest.json'
import india from '../public/data/india-states.json'
import { setOnce } from '../scripts/prepare-data'

const sample = growth as unknown as GrowthData
const costsSnapshot = costs as unknown as CostData

describe('snapshot queries', () => {
  it('keeps source-specific coverage and verifies independently observed anchors', () => {
    expect(yearRange(sample, 'capacity')).toEqual([2000, 2025])
    expect(yearRange(sample, 'generation')).toEqual([2000, 2024])
    expect(yearRange(sample, 'net')).toEqual([2001, 2025])
    expect(valueFor(sample, 'IND', 2025, 'capacity')).toBe(130.985)
    expect(valueFor(sample, WORLD, 2025, 'capacity')).toBe(2378.0415)
    expect(valueFor(sample, 'IND', 2025, 'generation')).toBeNull()
    expect(valueFor(sample, 'IND', 2025, 'perCapita')).toBeCloseTo(89.49, 1)
    expect(costsSnapshot.lcoe['Solar PV'].at(-1)).toEqual([2025, 43.5389566578384])
    expect(manifest.sources).toHaveLength(7)
    expect(manifest.sources.every(source => /^[a-f0-9]{64}$/.test(source.sha256))).toBe(true)
  })

  it('rejects duplicate import rows and independently validates MNRE anchors', () => {
    const observations = new Map<string, number>()
    setOnce(observations, 'IND/2025', 130.985)
    expect(() => setOnce(observations, 'IND/2025', 150)).toThrow(/Duplicate observation/)
    expect(observations.get('IND/2025')).toBe(130.985)
    expect(india.asOf).toBe('2026-10-31')
    expect(india.states).toHaveLength(36)
    expect(india.national.mw.total).toBe(174547.05)
    expect(india.states.find(state => state.id === 'rajasthan')?.mw.total).toBe(45627.96)
  })

  it('keeps missing data null and genuine negative capacity changes intact', () => {
    expect(valueFor(sample, 'unrecognized', 2025, 'capacity')).toBeNull()
    expect(valueFor(sample, WORLD, 2000, 'net')).toBeNull()
    expect(Object.values(sample.rows).some(series => Object.values(series).some(row => (row[1] ?? 0) < 0))).toBe(true)
    expect(netChange(88, 100)).toBe(-12)
    expect(netChange(4, null)).toBeNull()
    expect(netChange(4, 0)).toBe(4)
  })

  it('converts GW to watts before dividing and rejects invalid denominators', () => {
    expect(wattsPerPerson(10, 100_000_000)).toBe(100)
    expect(wattsPerPerson(10, 0)).toBeNull()
    expect(wattsPerPerson(null, 10)).toBeNull()
    expect(wattsPerPerson(0, 10)).toBe(0)
    expect(decline(10, 2)).toBe(80)
    expect(decline(0, 2)).toBeNull()
  })

  it('indexes comparisons only after finding a shared positive year', () => {
    expect(positiveBaseline([[[2000, 3], [2001, 4]], [[2000, 0], [2001, 1]]])).toBe(2001)
    expect(positiveBaseline([[[2000, 3]], [[2000, null]]])).toBeNull()
    expect(makeIndex([[2000, 2], [2001, 4], [2002, null]], 2000)).toEqual([[2000, 100], [2001, 200], [2002, null]])
  })

  it('fits log price to log capacity and skips missing and zero observations', () => {
    const fit = fitLearningCurve(
      [[2000, 4], [2001, 2], [2002, 1], [2003, 0], [2004, 3]],
      [[2000, 1], [2001, 2], [2002, 4], [2003, 8], [2004, null]],
    )
    expect(fit?.rate).toBeCloseTo(.5)
    expect(fit?.points).toHaveLength(3)
    expect(fit?.from).toBe(2000)
    expect(fit?.to).toBe(2002)
    const historical = fitLearningCurve(costsSnapshot.module, getSeries(sample, WORLD, 'capacity'))
    expect(historical?.points).toHaveLength(26)
  })
})

describe('share links and downloads', () => {
  it('clamps stale years and accepts four known, distinct countries', () => {
    const filters = parseGrowthFilters('?metric=share&year=2040&countries=ind,IND,CHN,USA,DEU,AUS,WORLD', sample)
    expect(filters).toMatchObject({ metric: 'share', year: 2024, countries: ['IND', 'CHN', 'USA', 'DEU'] })
    expect(parseGrowthFilters(growthSearch(filters), sample)).toEqual(filters)
    expect(parseGrowthFilters('?metric=constructor&year=wrong&countries=', sample)).toMatchObject({
      metric: 'capacity', year: 2025, countries: [],
    })
    expect(parseGrowthFilters('?metric=net&scale=log', sample).scale).toBe('linear')
  })

  it('serializes missing values and quoted names safely', () => {
    expect(csvText([['Congo, Dem. Rep.', 'Quote "test"', null, 0]])).toBe('"Congo, Dem. Rep.","Quote ""test""",,0\r\n')
  })
})
