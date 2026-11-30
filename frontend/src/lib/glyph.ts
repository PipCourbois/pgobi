/**
 * Glyphs: the shape and fill of each point marker.
 *
 * Markers are SVG paths. Each one stores its position in data-x / data-y, so
 * brushing and hover code can find points without reading circle attributes.
 */

import * as d3 from 'd3'
import { GLYPHS, type Glyph } from './encodings'

const SHAPE_TYPES: Record<Glyph, d3.SymbolType> = {
  circle: d3.symbolCircle,
  square: d3.symbolSquare,
  triangle: d3.symbolTriangle,
  diamond: d3.symbolDiamond,
}

/** Shape for each row: one chosen shape, or one shape per category when a column picks it */
export function glyphsForRows(rowCount: number, glyph: Glyph, glyphBy: (string | number | null)[] | null): Glyph[] {
  if (!glyphBy) return Array.from({ length: rowCount }, () => glyph)

  const categories = Array.from(new Set(glyphBy.map(String)))
  return glyphBy.map((value) => GLYPHS[categories.indexOf(String(value)) % GLYPHS.length])
}

/**
 * Filled or hollow for each row. A numeric column fills rows above its median;
 * a categorical column alternates filled and hollow across its categories.
 */
export function filledForRows(rowCount: number | number[], filled: boolean, filledBy: (string | number | null)[] | null): boolean[] {
  const count = Array.isArray(rowCount) ? rowCount.length : rowCount
  if (!filledBy) return Array.from({ length: count }, () => filled)

  const numbers = filledBy.map(Number)
  const isNumeric = filledBy.every((value) => value !== null && !Number.isNaN(Number(value)))
  if (isNumeric) {
    const median = d3.median(numbers) ?? 0
    return numbers.map((value) => value > median)
  }

  const categories = Array.from(new Set(filledBy.map(String)))
  return filledBy.map((value) => categories.indexOf(String(value)) % 2 === 0)
}

/** SVG path data for one marker of the given shape and radius */
export function markerPath(shape: Glyph, radius: number): string {
  const area = Math.PI * radius * radius
  return d3.symbol().type(SHAPE_TYPES[shape]).size(area)() ?? ''
}

/** Put a marker at a position, remembering it for brushing and tooltips */
export function placeMarker(marker: Element, x: number, y: number): void {
  marker.setAttribute('data-x', String(x))
  marker.setAttribute('data-y', String(y))
  marker.setAttribute('transform', `translate(${x},${y})`)
}

/** Where a marker was placed */
export function markerPosition(marker: Element): [number, number] {
  return [Number(marker.getAttribute('data-x')), Number(marker.getAttribute('data-y'))]
}
