'use client'

import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import {
  cleanInputs, learningDefaults, learningFields, rooftopDefaults, rooftopFields,
  type LearningInputs, type RooftopInputs,
} from './solar'

type SavedStudio = { roof: RooftopInputs; curve: LearningInputs }
type StudioState = SavedStudio & {
  updateRoof: (patch: Partial<RooftopInputs>) => void
  updateCurve: (patch: Partial<LearningInputs>) => void
  resetRoof: () => void
  resetCurve: () => void
}

export const useStudio = create<StudioState>()(persist(
  set => ({
    roof: rooftopDefaults,
    curve: learningDefaults,
    updateRoof: patch => set(state => ({ roof: cleanInputs(rooftopFields, { ...state.roof, ...patch }) })),
    updateCurve: patch => set(state => ({ curve: cleanInputs(learningFields, { ...state.curve, ...patch }) })),
    resetRoof: () => set({ roof: rooftopDefaults }),
    resetCurve: () => set({ curve: learningDefaults }),
  }),
  {
    name: 'solaratlas-studio',
    version: 1,
    storage: createJSONStorage(() => localStorage),
    skipHydration: true,
    partialize: ({ roof, curve }) => ({ roof, curve }),
    merge: (persisted, current) => {
      const data = persisted as Partial<SavedStudio> | null
      return {
        ...current,
        roof: cleanInputs(rooftopFields, data?.roof),
        curve: cleanInputs(learningFields, data?.curve),
      }
    },
  },
))
