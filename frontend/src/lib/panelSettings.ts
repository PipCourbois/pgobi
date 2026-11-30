/**
 * Panel settings: read a panel's own axes and column choices.
 *
 * A panel stores only what the user picked. When a stored column no longer
 * exists in the dataset, the panel falls back to the default instead of
 * pointing at a missing column.
 */

export interface PanelAxes {
  xAxis: string | null
  yAxis: string | null
}

/** A panel's X and Y axes, falling back to the given defaults for anything not set or no longer available */
export function panelAxes(
  settings: Record<string, unknown>,
  fallback: PanelAxes,
  availableColumns: string[]
): PanelAxes {
  return {
    xAxis: pickColumn(settings.xAxis, fallback.xAxis, availableColumns),
    yAxis: pickColumn(settings.yAxis, fallback.yAxis, availableColumns),
  }
}

/** A panel's dimensions, keeping only columns that still exist; falls back when none are stored */
export function panelDimensions(
  settings: Record<string, unknown>,
  fallback: string[],
  availableColumns: string[]
): string[] {
  const stored = settings.dimensions
  if (!Array.isArray(stored)) return fallback

  return stored.filter(
    (column): column is string => typeof column === 'string' && availableColumns.includes(column)
  )
}

function pickColumn(
  stored: unknown,
  fallback: string | null,
  availableColumns: string[]
): string | null {
  if (typeof stored === 'string' && availableColumns.includes(stored)) return stored
  return fallback
}
