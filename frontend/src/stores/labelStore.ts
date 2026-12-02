/**
 * Label store: point labels and the point the inspector is showing.
 * Labels are saved in localStorage; the inspected row is not, so a refresh closes the inspector.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { setRowLabel, type Labels } from '../lib/labels'

interface LabelState {
  labels: Labels
  /** Row index of the point the inspector shows, or null when it is closed */
  inspectedRow: number | null
  inspectRow: (rowIndex: number | null) => void
  setLabel: (rowIndex: number, text: string) => void
  resetLabels: () => void
}

export const useLabelStore = create<LabelState>()(
  persist(
    (set, get) => ({
      labels: {},
      inspectedRow: null,
      inspectRow: (rowIndex) => set({ inspectedRow: rowIndex }),
      setLabel: (rowIndex, text) => set({ labels: setRowLabel(get().labels, rowIndex, text) }),
      resetLabels: () => set({ labels: {}, inspectedRow: null }),
    }),
    {
      name: 'pgobi-labels',
      partialize: (state) => ({ labels: state.labels }),
    }
  )
)
