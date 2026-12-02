/**
 * Variable transformations: new columns computed from a numeric column.
 *
 * Each transform adds a column next to the original, so the original values are always
 * kept. Transformed columns show up in the axis, colour and panel column choices.
 * Missing values (null) stay missing, and statistics ignore them.
 */

import type { RowData } from '../types/dataset'

export const TRANSFORM_KINDS = [
  'log',
  'sqrt',
  'inverse',
  'zscore',
  'minmax',
  'rank',
  'boxcox',
] as const
export type TransformKind = (typeof TRANSFORM_KINDS)[number]

export const TRANSFORM_LABELS: Record<TransformKind, string> = {
  log: 'Log (handles zeros and negatives)',
  sqrt: 'Square root',
  inverse: 'Inverse (1 / x)',
  zscore: 'Standardize (z-score)',
  minmax: 'Min-max (0 to 1)',
  rank: 'Rank',
  boxcox: 'Box-Cox (uses λ)',
}

/** A saved transform: the column it reads, what it does, and λ for Box-Cox */
export interface Transform {
  id: string
  source: string
  kind: TransformKind
  lambda: number
}

export type TransformInput = Omit<Transform, 'id'>

/** A numeric value, or null when the cell is missing */
export type NumericCell = number | null

/** Name of the column a transform creates, e.g. log(Sepal.Length) */
export function transformName(input: TransformInput): string {
  const { source, kind, lambda } = input
  switch (kind) {
    case 'log':
      return `log(${source})`
    case 'sqrt':
      return `sqrt(${source})`
    case 'inverse':
      return `inverse(${source})`
    case 'zscore':
      return `z(${source})`
    case 'minmax':
      return `minmax(${source})`
    case 'rank':
      return `rank(${source})`
    case 'boxcox':
      return `boxcox(${source}, λ=${lambda})`
  }
}

function presentValues(values: NumericCell[]): number[] {
  return values.filter((value): value is number => value !== null && Number.isFinite(value))
}

/** Apply f to each present value; missing values stay null */
function mapPresent(values: NumericCell[], f: (value: number) => NumericCell): NumericCell[] {
  return values.map((value) => (value === null || !Number.isFinite(value) ? null : f(value)))
}

function meanAndSpread(values: number[]): { mean: number; spread: number } {
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length
  return { mean, spread: Math.sqrt(variance) }
}

/** Average ranks from 1, with tied values sharing the mean of their ranks */
function averageRanks(values: NumericCell[]): NumericCell[] {
  const ordered = values
    .map((value, index) => ({ value, index }))
    .filter((item): item is { value: number; index: number } => item.value !== null && Number.isFinite(item.value))
    .sort((a, b) => a.value - b.value)

  const ranks: NumericCell[] = values.map(() => null)
  let start = 0
  while (start < ordered.length) {
    let end = start
    while (end + 1 < ordered.length && ordered[end + 1].value === ordered[start].value) end++
    const averageRank = (start + end) / 2 + 1
    for (let k = start; k <= end; k++) ranks[ordered[k].index] = averageRank
    start = end + 1
  }
  return ranks
}

/** Log of the values, shifted so the smallest present value is 1 when zeros or negatives appear */
function logValues(values: NumericCell[]): NumericCell[] {
  const present = presentValues(values)
  if (present.length === 0) return values
  const smallest = Math.min(...present)
  const shift = smallest <= 0 ? 1 - smallest : 0
  return mapPresent(values, (value) => Math.log(value + shift))
}

function boxCoxValues(values: NumericCell[], lambda: number): NumericCell[] {
  return mapPresent(values, (value) => {
    if (value <= 0) return null
    return lambda === 0 ? Math.log(value) : (value ** lambda - 1) / lambda
  })
}

/** Compute a transform over one column. Returns one value per input row, in order. */
export function applyTransform(values: NumericCell[], kind: TransformKind, lambda: number): NumericCell[] {
  switch (kind) {
    case 'log':
      return logValues(values)
    case 'sqrt':
      return mapPresent(values, (value) => (value >= 0 ? Math.sqrt(value) : null))
    case 'inverse':
      return mapPresent(values, (value) => (value !== 0 ? 1 / value : null))
    case 'zscore': {
      const present = presentValues(values)
      if (present.length === 0) return values
      const { mean, spread } = meanAndSpread(present)
      return mapPresent(values, (value) => (spread === 0 ? 0 : (value - mean) / spread))
    }
    case 'minmax': {
      const present = presentValues(values)
      if (present.length === 0) return values
      const low = Math.min(...present)
      const high = Math.max(...present)
      return mapPresent(values, (value) => (high === low ? 0 : (value - low) / (high - low)))
    }
    case 'rank':
      return averageRanks(values)
    case 'boxcox':
      return boxCoxValues(values, lambda)
  }
}

function cellNumber(value: RowData[string]): NumericCell {
  return typeof value === 'number' ? value : null
}

/**
 * Rows with one extra column per transform. The original columns are copied unchanged.
 * With no transforms, the same array comes back.
 */
export function deriveColumns(rows: RowData[], transforms: Transform[]): RowData[] {
  if (transforms.length === 0) return rows

  const derived = transforms.map((transform) => ({
    name: transformName(transform),
    values: applyTransform(
      rows.map((row) => cellNumber(row[transform.source])),
      transform.kind,
      transform.lambda
    ),
  }))

  return rows.map((row, index) => {
    const extra: RowData = {}
    for (const column of derived) extra[column.name] = column.values[index]
    return { ...row, ...extra }
  })
}

/** Names of the numeric columns: the original ones, then the transformed ones */
export function numericColumnNames(baseNumeric: string[], transforms: Transform[]): string[] {
  const transformed = transforms.map(transformName).filter((name) => !baseNumeric.includes(name))
  return [...baseNumeric, ...transformed]
}

/**
 * Add a transform to the list. A transform with the same name as one already in the list
 * is not added again.
 */
export function addTransform(
  transforms: Transform[],
  input: TransformInput
): { transforms: Transform[]; added: boolean } {
  const name = transformName(input)
  if (transforms.some((existing) => transformName(existing) === name)) {
    return { transforms, added: false }
  }
  const transform: Transform = { id: createTransformId(), ...input }
  return { transforms: [...transforms, transform], added: true }
}

/** Remove the most recently added transform */
export function undoLastTransform(transforms: Transform[]): {
  transforms: Transform[]
  removed: Transform | undefined
} {
  if (transforms.length === 0) return { transforms, removed: undefined }
  const removed = transforms[transforms.length - 1]
  return { transforms: transforms.slice(0, -1), removed }
}

export function removeTransform(transforms: Transform[], id: string): Transform[] {
  return transforms.filter((transform) => transform.id !== id)
}

function createTransformId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
