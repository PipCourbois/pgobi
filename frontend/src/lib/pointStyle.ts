/**
 * Colour and size rules for points, shared by every point plot so the same
 * data looks the same everywhere.
 */

import * as d3 from 'd3'
import { DEFAULT_THEME, categoricalScale, type Theme } from './theme'

export const NO_VALUE_COLOR = DEFAULT_THEME.colours.point

/** Colour for each row: one palette colour per category, the default where a row has no value */
export function categoricalColors(
  values: (string | number | null | undefined)[],
  theme: Theme = DEFAULT_THEME
): string[] {
  const categories = Array.from(
    new Set(values.filter((value) => value !== null && value !== undefined).map(String))
  )
  const palette = categoricalScale(theme, categories)

  return values.map((value) =>
    value === null || value === undefined ? theme.colours.point : palette(String(value))
  )
}

/** Radius for each row: smallest value gets minRadius, largest gets maxRadius */
export function sizeRadii(values: number[], minRadius: number, maxRadius: number): number[] {
  if (values.length === 0) return []

  const [low, high] = d3.extent(values) as [number, number]
  if (low === high) {
    return values.map(() => (minRadius + maxRadius) / 2)
  }

  const scale = d3.scaleLinear().domain([low, high]).range([minRadius, maxRadius])
  return values.map((value) => scale(value))
}
