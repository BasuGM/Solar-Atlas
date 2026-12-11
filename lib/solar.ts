export const rooftopFields = {
  capacity: { min: 1, max: 20, initial: 5 },
  sun: { min: 2, max: 7, initial: 5 },
  ratio: { min: .60, max: .90, initial: .80 },
  installedPerKW: { min: 0, max: 2_000_000, initial: 50_000 },
  retailTariff: { min: 0, max: 100, initial: 8 },
  selfConsumption: { min: 0, max: 100, initial: 70 },
  exportTariff: { min: 0, max: 100, initial: 3 },
  subsidy: { min: 0, max: 40_000_000, initial: 0 },
} as const

export const learningFields = {
  price: { min: .01, max: 150, initial: 1 },
  capacity: { min: .1, max: 10_000, initial: 100 },
  rate: { min: 5, max: 40, initial: 20 },
  doublings: { min: 0, max: 12, initial: 5 },
} as const

type Fields = Record<string, { min: number; max: number; initial: number }>
type Input<T extends Fields> = { [Key in keyof T]: number }

export type RooftopInputs = Input<typeof rooftopFields>
export type LearningInputs = Input<typeof learningFields>

export function cleanInputs<T extends Fields>(fields: T, candidate?: Partial<Input<T>> | null): Input<T> {
  return Object.fromEntries(Object.entries(fields).map(([key, field]) => {
    const value = candidate?.[key]
    return [key, typeof value === 'number' && Number.isFinite(value)
      ? Math.min(field.max, Math.max(field.min, value)) : field.initial]
  })) as Input<T>
}

export const rooftopDefaults = cleanInputs(rooftopFields)
export const learningDefaults = cleanInputs(learningFields)

export function rooftop(input: RooftopInputs) {
  const annual = input.capacity * input.sun * 365 * input.ratio
  const selfConsumed = annual * input.selfConsumption / 100
  const exported = annual - selfConsumed
  const savings = selfConsumed * input.retailTariff + exported * input.exportTariff
  const gross = input.capacity * input.installedPerKW
  const net = Math.max(0, gross - input.subsidy)
  return { annual, monthly: annual / 12, selfConsumed, exported, savings, gross, net, payback: savings > 0 ? net / savings : null }
}

export function learning(input: LearningInputs) {
  const multiplier = 2 ** input.doublings
  const modeledPrice = input.price * (1 - input.rate / 100) ** input.doublings
  return { multiplier, modeledPrice, capacity: input.capacity * multiplier, reduction: 1 - modeledPrice / input.price }
}

export function dayOutput(hour: number, cloud: number) {
  if (hour <= 6 || hour >= 18) return 0
  return Math.sin((hour - 6) / 12 * Math.PI) * (1 - .75 * cloud / 100)
}

export function scaleArray(input: { generationGWh: number; moduleW: number; sunHours: number; ratio: number; efficiency: number }) {
  const capacityKW = input.generationGWh * 1e6 / (input.sunHours * 365 * input.ratio)
  const panels = Math.ceil(capacityKW * 1000 / input.moduleW)
  const moduleArea = panels * input.moduleW / (1000 * input.efficiency)
  return { capacityKW, installedKW: panels * input.moduleW / 1000, panels, moduleArea }
}
