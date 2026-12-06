/**
 * Correlation matrix helpers: pairwise Pearson correlations, ordering by strength,
 * a colour scale for the heatmap, and a CSV export.
 */

import * as d3 from 'd3'
import { correlation } from './dimensionSuggestion'
import { DEFAULT_THEME, type Theme } from './theme'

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
 * The theme's negative colour at -1, neutral at 0 and positive at +1, mixed linearly between.
 * Returns an rgb() string. Values outside -1 to 1 are clamped.
 */
export function correlationColour(r: number, theme: Theme = DEFAULT_THEME): string {
  const value = Math.max(-1, Math.min(1, Number.isFinite(r) ? r : 0))
  const neutral = d3.rgb(theme.colours.neutral)
  const end = d3.rgb(value >= 0 ? theme.colours.positive : theme.colours.negative)
  const share = Math.abs(value)
  const mix = (from: number, to: number) => Math.round(from + (to - from) * share)
  return `rgb(${mix(neutral.r, end.r)},${mix(neutral.g, end.g)},${mix(neutral.b, end.b)})`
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
