/**
 * Encoding store: colour, size, glyph and fill shared by every point plot
 * in the workspace. Saved in localStorage and synced across browser tabs.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { defaultEncodings, updateEncodings, type Encodings } from '../lib/encodings'

interface EncodingState {
  encodings: Encodings
  setEncodings: (changes: Partial<Encodings>) => void
  resetEncodings: () => void
}

export const useEncodingStore = create<EncodingState>()(
  persist(
    (set) => ({
      encodings: defaultEncodings(),
      setEncodings: (changes) =>
        set((state) => ({ encodings: updateEncodings(state.encodings, changes) })),
      resetEncodings: () => set({ encodings: defaultEncodings() }),
    }),
    { name: 'pgobi-encodings' }
  )
)
