import { describe, expect, it } from 'vitest'
import {
  cleanInputs, dayOutput, learning, learningDefaults, rooftop, rooftopDefaults, rooftopFields, scaleArray,
} from '../lib/solar'

describe('rooftop economics', () => {
  it('matches the supplied INR reference calculation', () => {
    const result = rooftop(rooftopDefaults)
    expect(result.annual).toBe(7300)
    expect(result.monthly).toBeCloseTo(608.333, 3)
    expect(result.selfConsumed).toBe(5110)
    expect(result.exported).toBe(2190)
    expect(result.savings).toBe(47450)
    expect(result.gross).toBe(250000)
    expect(result.net).toBe(250000)
    expect(result.payback).toBeCloseTo(5.27, 2)
  })

  it('distinguishes zero annual savings from immediate payback', () => {
    expect(rooftop({ ...rooftopDefaults, retailTariff: 0, exportTariff: 0 }).payback).toBeNull()
    const free = rooftop({ ...rooftopDefaults, subsidy: 300000 })
    expect(free.net).toBe(0)
    expect(free.payback).toBe(0)
    expect(rooftop({ ...rooftopDefaults, subsidy: 300000, retailTariff: 0, exportTariff: 0 }).payback).toBeNull()
  })

  it('clamps invalid saved preferences and preserves legitimate zero values', () => {
    const input = cleanInputs(rooftopFields, { capacity: 80, ratio: Number.NaN, selfConsumption: 0, sun: -4 })
    expect(input.capacity).toBe(20)
    expect(input.ratio).toBe(.8)
    expect(input.selfConsumption).toBe(0)
    expect(input.sun).toBe(2)
  })
})

describe('learning scenarios', () => {
  it('applies a percentage learning rate per capacity doubling', () => {
    const result = learning({ price: 2, capacity: 100, rate: 25, doublings: 2 })
    expect(result.modeledPrice).toBe(1.125)
    expect(result.multiplier).toBe(4)
    expect(result.capacity).toBe(400)
    expect(result.reduction).toBeCloseTo(.4375)
  })

  it('leaves the starting price and capacity at zero doublings', () => {
    expect(learning({ ...learningDefaults, doublings: 0 })).toEqual({
      multiplier: 1, modeledPrice: learningDefaults.price, capacity: learningDefaults.capacity, reduction: 0,
    })
  })
})

describe('day and scale experiments', () => {
  it('bounds the illustrative solar curve by daylight and cloud cover', () => {
    expect(dayOutput(2, 0)).toBe(0)
    expect(dayOutput(18, 0)).toBe(0)
    expect(dayOutput(12, 0)).toBe(1)
    expect(dayOutput(12, 100)).toBe(.25)
  })

  it('rounds up the panel count and computes the module area using rated irradiance', () => {
    const result = scaleArray({ generationGWh: 1, moduleW: 550, sunHours: 5, ratio: .8, efficiency: .22 })
    expect(result.capacityKW).toBeCloseTo(684.9315, 3)
    expect(result.panels).toBe(1246)
    expect(result.installedKW).toBeCloseTo(685.3)
    expect(result.moduleArea).toBeCloseTo(3115)
  })
})
