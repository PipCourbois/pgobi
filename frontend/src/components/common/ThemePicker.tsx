/**
 * Header control for the plot theme. Changing it redraws every plot in the new theme.
 * The next brush's colour follows the theme unless the user picked their own colour;
 * brushes already made keep their colours.
 */

import { BUILT_THEME_IDS, nextBrushColour, themeById } from '../../lib/themePresets'
import { useThemeStore } from '../../stores/themeStore'
import { useBrushStore } from '../../stores/brushStore'

export function ThemePicker() {
  const themeId = useThemeStore((state) => state.themeId)
  const setThemeId = useThemeStore((state) => state.setThemeId)

  const handleChange = (nextId: string) => {
    const { brushStyle, setBrushStyle } = useBrushStore.getState()
    const colour = nextBrushColour(brushStyle.colour, themeById(themeId), themeById(nextId))
    if (colour !== brushStyle.colour) setBrushStyle({ ...brushStyle, colour })
    setThemeId(nextId)
  }

  return (
    <label className="flex items-center gap-2 text-sm text-gray-700">
      Plot theme
      <select
        value={themeId}
        onChange={(event) => handleChange(event.target.value)}
        className="rounded border border-gray-300 bg-white px-2 py-1.5 text-sm"
      >
        {BUILT_THEME_IDS.map((id) => (
          <option key={id} value={id}>
            {themeById(id).name}
          </option>
        ))}
      </select>
    </label>
  )
}
