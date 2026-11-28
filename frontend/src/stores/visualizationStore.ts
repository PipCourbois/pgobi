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
import type { VisualizationState } from '../types/visualization'

/**
 * Zustand store for visualization state
 *
 * Usage:
 *   const { xAxis, setXAxis } = useVisualizationStore()
 */
export const useVisualizationStore = create<VisualizationState>((set) => ({
  // Current axis selections
  xAxis: null,
  yAxis: null,

  // Current encoding selections
  colorEncoding: null,
  sizeEncoding: null,

  // Brushed (selected) point indices
  brushedPointIds: [],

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
}))
