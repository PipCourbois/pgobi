/**
 * Histogram binning for one numeric column.
 *
 * Each bin records the row indices that fall in it, so a plot can show how many
 * brushed rows sit in each bin.
 */

export const DEFAULT_BIN_COUNT = 20
export const MIN_BIN_COUNT = 3
export const MAX_BIN_COUNT = 100

export interface HistogramSettings {
  column: string | null
  bins: number
}

/** A histogram panel's column and bin count, from its stored settings; falls back to defaults */
export function histogramSettingsOf(
  settings: Record<string, unknown>,
  numericColumns: string[]
): HistogramSettings {
  const stored = settings.column
  const column = typeof stored === 'string' && numericColumns.includes(stored) ? stored : (numericColumns[0] ?? null)
  const requested = typeof settings.bins === 'number' ? Math.round(settings.bins) : DEFAULT_BIN_COUNT
  const bins = Math.min(MAX_BIN_COUNT, Math.max(MIN_BIN_COUNT, requested))
  return { column, bins }
}

export interface HistogramBin {
  x0: number
  x1: number
  rows: number[]
}

/** Split the finite values into `binCount` equal-width bins; the last bin includes its upper edge */
export function histogramBins(values: number[], binCount: number): HistogramBin[] {
  const finite = values
    .map((value, row) => ({ value, row }))
    .filter(({ value }) => Number.isFinite(value))
  if (finite.length === 0 || binCount < 1) return []

  const min = finite.reduce((lowest, { value }) => Math.min(lowest, value), Number.POSITIVE_INFINITY)
  const max = finite.reduce((highest, { value }) => Math.max(highest, value), Number.NEGATIVE_INFINITY)
  const width = max === min ? 1 : (max - min) / binCount

  const bins: HistogramBin[] = Array.from({ length: binCount }, (_, i) => ({
    x0: min + i * width,
    x1: min + (i + 1) * width,
    rows: [],
  }))

  for (const { value, row } of finite) {
    const index = Math.min(binCount - 1, Math.floor((value - min) / width))
    bins[index].rows.push(row)
  }
  return bins
}
