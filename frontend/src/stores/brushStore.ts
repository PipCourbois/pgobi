/**
 * Brush store: the brushes the user has made, in order.
 *
 * Saved in localStorage and synced across browser tabs, so brushes made in one
 * tab appear in the others.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { addBrush, removeRows, resetBrushes, DEFAULT_BRUSH_STYLE, type Brush, type BrushStyle } from '../lib/brushes'

interface BrushState {
  brushes: Brush[]
  brushStyle: BrushStyle // the style the next brush will take
  setBrushStyle: (style: BrushStyle) => void
  addBrush: (rows: number[], style: BrushStyle) => void
  resetBrushes: () => void
  reset: () => void // brushes and the next-brush style, back to the starting state
  removeRows: (rows: number[]) => void // take these rows out of every brush
}

export const useBrushStore = create<BrushState>()(
  persist(
    (set) => ({
      brushes: [],
      brushStyle: DEFAULT_BRUSH_STYLE,
      setBrushStyle: (style) => set({ brushStyle: style }),
      addBrush: (rows, style) => set((state) => ({ brushes: addBrush(state.brushes, rows, style) })),
      resetBrushes: () => set({ brushes: resetBrushes() }),
      reset: () => set({ brushes: resetBrushes(), brushStyle: DEFAULT_BRUSH_STYLE }),
      removeRows: (rows) => set((state) => ({ brushes: removeRows(state.brushes, rows) })),
    }),
    { name: 'pgobi-brushes' }
  )
)
