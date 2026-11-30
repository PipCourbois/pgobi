/**
 * Choosing columns for matrix-style plots (SPLOM and parallel coordinates).
 *
 * Both plots get hard to read past about ten columns, so they show at most
 * MAX_MATRIX_DIMENSIONS. Suggestions favour columns whose values spread across
 * their range, and skip columns that repeat an already chosen column.
 */

import type { RowData } from '../types/dataset'

export const MAX_MATRIX_DIMENSIONS = 10

const HISTOGRAM_BINS = 10
/** Columns this correlated (in either direction) show nearly the same picture */
const MAX_CORRELATION = 0.9

/** Keep at most `max` columns, in the order given */
export function limitDimensions(dimensions: string[], max: number = MAX_MATRIX_DIMENSIONS): string[] {
  return dimensions.slice(0, max)
}

/** A column's values as numbers, with NaN for anything that is not a number */
function columnValues(rows: RowData[], column: string): number[] {
  return rows.map((row) => {
    const raw = row[column]
    return typeof raw === 'number' ? raw : Number.NaN
  })
}

/**
 * How evenly the finite values spread across the column's range, from 0 (constant) to 1 (even).
 * Uses the entropy of a 10-bin histogram, so it does not depend on the column's units.
 */
export function spreadScore(values: number[]): number {
  const finite = values.filter(Number.isFinite)
  if (finite.length === 0) return 0

  const min = finite.reduce((lowest, value) => Math.min(lowest, value), Number.POSITIVE_INFINITY)
  const max = finite.reduce((highest, value) => Math.max(highest, value), Number.NEGATIVE_INFINITY)
  if (max === min) return 0

  const counts = new Array<number>(HISTOGRAM_BINS).fill(0)
  for (const value of finite) {
    const bin = Math.min(HISTOGRAM_BINS - 1, Math.floor(((value - min) / (max - min)) * HISTOGRAM_BINS))
    counts[bin] += 1
  }

  let entropy = 0
  for (const count of counts) {
    if (count === 0) continue
    const probability = count / finite.length
    entropy -= probability * Math.log(probability)
  }
  return entropy / Math.log(HISTOGRAM_BINS)
}

/** Pearson correlation over the rows where both values are numbers; 0 when undefined */
export function correlation(a: number[], b: number[]): number {
  let n = 0
  let sumA = 0
  let sumB = 0
  let sumAA = 0
  let sumBB = 0
  let sumAB = 0
  for (let i = 0; i < a.length; i++) {
    if (!Number.isFinite(a[i]) || !Number.isFinite(b[i])) continue
    n += 1
    sumA += a[i]
    sumB += b[i]
    sumAA += a[i] * a[i]
    sumBB += b[i] * b[i]
    sumAB += a[i] * b[i]
  }
  if (n < 2) return 0

  const covariance = sumAB - (sumA * sumB) / n
  const varianceA = sumAA - (sumA * sumA) / n
  const varianceB = sumBB - (sumB * sumB) / n
  if (varianceA <= 0 || varianceB <= 0) return 0
  return covariance / Math.sqrt(varianceA * varianceB)
}

interface ScoredColumn {
  column: string
  values: number[]
  spread: number
}

/**
 * Pick up to `count` columns to show. Walks the columns from most to least spread,
 * skipping any column that is too correlated with one already chosen. If that leaves
 * too few, the skipped columns fill the remaining places. Constant columns are never picked.
 * Returns the picks in the order the columns were given.
 */
export function suggestDimensions(
  rows: RowData[],
  columns: string[],
  count: number = MAX_MATRIX_DIMENSIONS
): string[] {
  const ranked = columns
    .map((column) => {
      const values = columnValues(rows, column)
      return { column, values, spread: spreadScore(values) }
    })
    .filter((scored) => scored.spread > 0)
    .sort((a, b) => b.spread - a.spread)

  const chosen: ScoredColumn[] = []
  const skipped: ScoredColumn[] = []
  for (const candidate of ranked) {
    if (chosen.length >= count) break
    const repeats = chosen.some(
      (picked) => Math.abs(correlation(candidate.values, picked.values)) > MAX_CORRELATION
    )
    if (repeats) {
      skipped.push(candidate)
    } else {
      chosen.push(candidate)
    }
  }
  for (const candidate of skipped) {
    if (chosen.length >= count) break
    chosen.push(candidate)
  }

  const chosenNames = new Set(chosen.map((scored) => scored.column))
  return columns.filter((column) => chosenNames.has(column))
}
