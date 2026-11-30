/**
 * useEncodedPoints Hook
 *
 * Colours, sizes, shapes and fill for the points of a projection plot, from the
 * shared workspace encodings. Projection points are in dataset row order, so the
 * full dataset is needed; until it loads, the plots use their default look.
 */

import { useMemo } from 'react'
import { useFullRows } from './useFullRows'
import { useEncodingStore } from '../stores/encodingStore'
import { categoricalColors, sizeRadii } from '../lib/pointStyle'
import { glyphsForRows, filledForRows } from '../lib/glyph'
import type { Glyph } from '../lib/encodings'

const MIN_RADIUS = 2
const MAX_RADIUS = 6

export interface EncodedPoints {
  colors?: string[]
  radii?: number[]
  glyphs?: Glyph[]
  filled?: boolean[]
}

type CellValue = string | number | null

export function useEncodedPoints(): EncodedPoints {
  const fullRows = useFullRows()
  const colorBy = useEncodingStore((state) => state.encodings.colorBy)
  const sizeBy = useEncodingStore((state) => state.encodings.sizeBy)
  const glyph = useEncodingStore((state) => state.encodings.glyph)
  const glyphBy = useEncodingStore((state) => state.encodings.glyphBy)
  const filled = useEncodingStore((state) => state.encodings.filled)
  const filledBy = useEncodingStore((state) => state.encodings.filledBy)

  return useMemo(() => {
    if (!fullRows) return {}

    const column = (name: string | null) =>
      name ? fullRows.map((row) => row[name] as CellValue) : null

    const colors = colorBy ? categoricalColors(column(colorBy) ?? []) : undefined
    const radii = sizeBy
      ? sizeRadii(
          fullRows.map((row) => Number(row[sizeBy]) || 0),
          MIN_RADIUS,
          MAX_RADIUS
        )
      : undefined
    const glyphs = glyphsForRows(fullRows.length, glyph, column(glyphBy))
    const filledFlags = filledForRows(fullRows.length, filled, column(filledBy))

    return { colors, radii, glyphs, filled: filledFlags }
  }, [fullRows, colorBy, sizeBy, glyph, glyphBy, filled, filledBy])
}
