import type { RowData } from '../types/dataset'

/**
 * Categorical (text) columns: the category list, counts for bar and mosaic plots, and
 * the offsets that spread points apart on a categorical axis.
 */

/** Distinct present values, sorted. Missing values are left out. */
export function categoriesOf(values: (string | null)[]): string[] {
  const present = new Set<string>()
  for (const value of values) {
    if (value !== null) present.add(value)
  }
  return [...present].sort()
}

/** How many rows hold each category, in the order of the categories */
export function categoryCounts(values: (string | null)[], categories: string[]): number[] {
  const counts = new Map<string, number>(categories.map((category) => [category, 0]))
  for (const value of values) {
    if (value !== null && counts.has(value)) counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  return categories.map((category) => counts.get(category) ?? 0)
}

/**
 * Rows for each pair of categories: result[i][j] counts the rows where the first column
 * is categoriesA[i] and the second is categoriesB[j]. Rows missing either value are skipped.
 */
export function crossCounts(
  valuesA: (string | null)[],
  valuesB: (string | null)[],
  categoriesA: string[],
  categoriesB: string[]
): number[][] {
  const table = categoriesA.map(() => categoriesB.map(() => 0))
  valuesA.forEach((a, row) => {
    const b = valuesB[row]
    const i = a === null ? -1 : categoriesA.indexOf(a)
    const j = b === null ? -1 : categoriesB.indexOf(b)
    if (i >= 0 && j >= 0) table[i][j] += 1
  })
  return table
}

/** The index of a category in the list, or null when it is missing or not listed */
export function categoryPosition(value: string | null, categories: string[]): number | null {
  if (value === null) return null
  const index = categories.indexOf(value)
  return index >= 0 ? index : null
}

/**
 * A fixed offset in [-amount, amount] for a row. It looks random, but the same row always
 * gets the same offset, so the plot does not shift when it redraws.
 */
export function jitterOf(rowIndex: number, amount: number): number {
  const fraction = Math.sin(rowIndex * 12.9898 + 78.233) * 43758.5453
  const unit = fraction - Math.floor(fraction) // in [0, 1)
  return (unit * 2 - 1) * amount
}

/** A panel's stored column when it still exists, otherwise the first available text column */
export function pickCategoricalColumn(stored: unknown, available: string[]): string | null {
  if (typeof stored === 'string' && available.includes(stored)) return stored
  return available[0] ?? null
}

/** How far, in category units, points are spread either side of their category */
export const CATEGORY_JITTER = 0.3

const NUMERIC_DTYPES = ['float64', 'int64']

/**
 * The categories of a text axis, or undefined when the column is numeric (or not in the dataset).
 * A transformed column is numeric, so it never counts as a text axis.
 */
export function axisCategories(
  column: string | null,
  dtypes: Record<string, string>,
  rows: RowData[]
): string[] | undefined {
  if (!column || !(column in dtypes) || NUMERIC_DTYPES.includes(dtypes[column])) return undefined
  return categoriesOf(rows.map((row) => textCell(row[column])))
}

/**
 * A row's position on an axis: the number itself, or for a text axis the category's position
 * plus a small offset so points in the same category do not sit on top of each other.
 * Returns null when a text axis has no value for this row.
 */
export function axisValue(
  cell: RowData[string] | undefined,
  categories: string[] | undefined,
  rowIndex: number
): number | null {
  if (!categories) return Number(cell) || 0
  const position = categoryPosition(textCell(cell), categories)
  return position === null ? null : position + jitterOf(rowIndex, CATEGORY_JITTER)
}

function textCell(cell: RowData[string] | undefined): string | null {
  return typeof cell === 'string' ? cell : null
}
