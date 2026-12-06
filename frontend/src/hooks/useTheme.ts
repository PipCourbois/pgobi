/**
 * The plot theme the user chose in the header picker.
 */

import type { Theme } from '../lib/theme'
import { themeById } from '../lib/themePresets'
import { useThemeStore } from '../stores/themeStore'

export function useTheme(): Theme {
  const themeId = useThemeStore((state) => state.themeId)
  return themeById(themeId)
}
