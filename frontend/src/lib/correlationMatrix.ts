/**
 * Correlation matrix helpers: pairwise Pearson correlations, ordering by strength,
 * a colour scale for the heatmap, and a CSV export.
 */

import { correlation } from './dimensionSuggestion'

/** The correlation of every column with every other, as a square matrix (1 on the diagonal) */
export function correlationMatrix(columns: number[][]): number[][] {
  return columns.map((a, i) =>
    columns.map((b, j) => (i === j ? 1 : correlation(a, b)))
  )
}

/** Column indices ordered by the strongest absolute correlation each has with any other column */
export function orderByStrength(matrix: number[][]): number[] {
  const strength = matrix.map((row, i) =>
    row.reduce((best, value, j) => (i === j ? best : Math.max(best, Math.abs(value))), 0)
  )
  return matrix.map((_, i) => i).sort((a, b) => strength[b] - strength[a])
}

/**
 * Blue for negative, white for zero and red for positive correlation. Returns an rgb() string.
 * Values outside -1 to 1 are clamped.
 */
export function correlationColour(r: number): string {
  const value = Math.max(-1, Math.min(1, Number.isFinite(r) ? r : 0))
  const fade = Math.round(255 * (1 - Math.abs(value)))
  if (value >= 0) return `rgb(255,${fade},${fade})`
  return `rgb(${fade},${fade},255)`
}

/** Whether a correlation is strong enough to show at this threshold (compared by absolute value) */
export function meetsThreshold(r: number, threshold: number): boolean {
  return Number.isFinite(r) && Math.abs(r) >= threshold
}

/** The matrix as CSV: a header row of column names, then one row per column */
export function correlationCsv(names: string[], matrix: number[][]): string {
  const header = ['column', ...names].join(',')
  const body = matrix.map((row, i) =>
    [names[i], ...row.map((value) => value.toFixed(4))].join(',')
  )
  return [header, ...body].join('\n')
}
