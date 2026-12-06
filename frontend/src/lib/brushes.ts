/**
 * Brush list: each brush holds the rows it selected and the style they take.
 *
 * Brushes are kept in order, so the most recent brush wins where brushes overlap.
 * Every function returns a new list and never changes the one it was given.
 */

import type { Glyph } from './encodings'
import { DEFAULT_THEME } from './theme'

export interface BrushStyle {
  colour: string
  shape: Glyph
  filled: boolean
}

export interface Brush {
  id: string
  rows: number[] // row indices this brush selected
  style: BrushStyle
}

/** Orange, filled, circle: the look of a brushed row until another style is chosen */
export const DEFAULT_BRUSH_STYLE: BrushStyle = {
  colour: DEFAULT_THEME.colours.brushed,
  shape: 'circle',
  filled: true,
}

function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/** Add a brush after the existing ones, so it is the most recent */
export function addBrush(brushes: Brush[], rows: number[], style: BrushStyle): Brush[] {
  return [...brushes, { id: createId(), rows: [...rows], style: { ...style } }]
}

/** The style of the most recent brush that holds the row, or null if no brush holds it */
export function styleForRow(brushes: Brush[], row: number): BrushStyle | null {
  for (let i = brushes.length - 1; i >= 0; i--) {
    if (brushes[i].rows.includes(row)) return brushes[i].style
  }
  return null
}

/** Every row held by any brush, each listed once */
export function brushedRows(brushes: Brush[]): number[] {
  return Array.from(new Set(brushes.flatMap((brush) => brush.rows)))
}

/** The style for each brushed row, from the most recent brush that holds it */
export function brushStylesByRow(brushes: Brush[]): Map<number, BrushStyle> {
  const byRow = new Map<number, BrushStyle>()
  for (const brush of brushes) {
    for (const row of brush.rows) byRow.set(row, brush.style)
  }
  return byRow
}

/** Clear every brush */
export function resetBrushes(): Brush[] {
  return []
}

/** Take the given rows out of every brush. Brushes left empty are dropped. */
export function removeRows(brushes: Brush[], rows: number[]): Brush[] {
  const removed = new Set(rows)
  return brushes
    .map((brush) => ({ ...brush, rows: brush.rows.filter((row) => !removed.has(row)) }))
    .filter((brush) => brush.rows.length > 0)
}
