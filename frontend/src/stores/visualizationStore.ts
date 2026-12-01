/**
 * Visualization Store
 *
 * Manages visualization configuration state:
 * - Axis selections (X, Y)
 * - Color and size encodings
 * - Brush selection (selected point IDs)
 *
 * This store is separate from datasetStore because visualization state
 * can change independently of the loaded dataset.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { VisualizationState } from '../types/visualization'

/**
 * Zustand store for visualization state with localStorage persistence
 *
 * Persists:
 * - Axis selections (xAxis, yAxis)
 * - Encoding selections (colorEncoding, sizeEncoding)
 * - Brush selection (brushedPointIds)
 *
 * Usage:
 *   const { xAxis, setXAxis } = useVisualizationStore()
 */
export const useVisualizationStore = create<VisualizationState>()(
  persist(
    (set) => ({
  // Current axis selections
  xAxis: null,
  yAxis: null,

  // Current encoding selections
  colorEncoding: null,
  sizeEncoding: null,

  // Brushed (selected) point indices
  brushedPointIds: [],

  // Brush shape and how it combines with existing brushes; both are choices the user keeps
  brushShape: 'rectangle',
  brushCombine: 'add',
  setBrushShape: (shape) => set({ brushShape: shape }),
  setBrushCombine: (combine) => set({ brushCombine: combine }),

  // Actions
  setXAxis: (column) => set({ xAxis: column }),
  setYAxis: (column) => set({ yAxis: column }),
  setColorEncoding: (column) => set({ colorEncoding: column }),
  setSizeEncoding: (column) => set({ sizeEncoding: column }),
  setBrushedPoints: (ids) => set({ brushedPointIds: ids }),
  clearBrush: () => set({ brushedPointIds: [] }),

  // Reset all visualization state
  reset: () =>
    set({
      xAxis: null,
      yAxis: null,
      colorEncoding: null,
      sizeEncoding: null,
      brushedPointIds: [],
    }),
    }),
    {
      name: 'pgobi-visualization-state', // localStorage key
    }
  )
)
