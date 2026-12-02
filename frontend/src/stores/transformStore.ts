/**
 * Transform store: the variable transformations applied to the loaded dataset.
 * Saved in localStorage so they survive a refresh, and cleared by Reset All.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  addTransform,
  removeTransform,
  undoLastTransform,
  type Transform,
  type TransformInput,
} from '../lib/transformations'

interface TransformState {
  transforms: Transform[]
  /** Adds a transform; returns it, or null when one with the same name already exists */
  addTransform: (input: TransformInput) => Transform | null
  /** Removes the most recent transform and returns it */
  undoTransform: () => Transform | undefined
  removeTransform: (id: string) => void
  resetTransforms: () => void
}

export const useTransformStore = create<TransformState>()(
  persist(
    (set, get) => ({
      transforms: [],
      addTransform: (input) => {
        const result = addTransform(get().transforms, input)
        if (!result.added) return null
        set({ transforms: result.transforms })
        return result.transforms[result.transforms.length - 1]
      },
      undoTransform: () => {
        const result = undoLastTransform(get().transforms)
        set({ transforms: result.transforms })
        return result.removed
      },
      removeTransform: (id) => set((state) => ({ transforms: removeTransform(state.transforms, id) })),
      resetTransforms: () => set({ transforms: [] }),
    }),
    { name: 'pgobi-transforms' }
  )
)
