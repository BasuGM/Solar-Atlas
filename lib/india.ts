export const stateCategories = {
  total: { label: 'Total solar', source: 'Solar Power Total' },
  ground: { label: 'Ground-mounted', source: 'Ground Mounted Solar Power' },
  rooftop: { label: 'Rooftop', source: 'Rooftop Solar Power (including PM Surya Ghar Yojna)' },
  hybrid: { label: 'Hybrid solar', source: 'Hybrid Solar Component' },
  offgrid: { label: 'Off-grid / KUSUM', source: 'Off-Grid Solar Power/KUSUM' },
} as const

export type StateCategory = keyof typeof stateCategories

export type StateCapacity = {
  id: string
  name: string
  mw: Record<StateCategory, number | null>
}

export type IndiaStateData = {
  asOf: string
  national: StateCapacity
  unallocated: StateCapacity | null
  states: StateCapacity[]
}
