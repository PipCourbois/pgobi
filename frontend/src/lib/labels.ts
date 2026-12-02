/**
 * Point labels: a short text note attached to a row (a point in every plot).
 *
 * Labels are keyed by row index, so one label shows on that point in every plot.
 * Exporting writes the dataset's columns with a label column added.
 */

import type { RowData } from '../types/dataset'

/** Row index -> label text. Keys are strings because they are saved as JSON. */
export type Labels = Record<string, string>

/** A copy of the labels with one row's label set. Empty text removes the label. */
export function setRowLabel(labels: Labels, rowIndex: number, text: string): Labels {
  const trimmed = text.trim()
  const next = { ...labels }
  if (trimmed === '') {
    delete next[String(rowIndex)]
  } else {
    next[String(rowIndex)] = trimmed
  }
  return next
}

/** One CSV cell: quoted when it holds a comma, a quote or a line break */
function csvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return ''
  const text = String(value)
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** The dataset as CSV: its columns, then a label column (blank for unlabelled rows) */
export function labelledCsv(columns: string[], rows: RowData[], labels: Labels): string {
  const header = [...columns, 'label'].map(csvCell).join(',')
  const body = rows.map((row, index) =>
    [...columns.map((column) => csvCell(row[column])), csvCell(labels[String(index)] ?? null)].join(',')
  )
  return [header, ...body].join('\n') + '\n'
}
