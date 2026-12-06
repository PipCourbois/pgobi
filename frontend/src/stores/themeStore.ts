/**
 * Theme store: which plot theme the user chose.
 *
 * Saved in localStorage and synced across browser tabs. It is a preference, so
 * Reset all and saved sessions leave it alone.
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ThemeState {
  themeId: string
  setThemeId: (id: string) => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      themeId: 'default',
      setThemeId: (id) => set({ themeId: id }),
    }),
    { name: 'pgobi-theme' }
  )
)
