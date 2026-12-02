/**
 * WebGL points for the grand tour
 *
 * The tour moves every point on each frame, so the look of each point (colour, size, shape,
 * fill) is packed only when a brush or an encoding changes. Each frame then rewrites only the
 * positions and redraws the canvas.
 */

import type * as d3 from 'd3'
import { DEFAULT_FILL } from '../embeddingBrush'
import type { BrushStyle } from '../brushes'
import type { DataPoint } from '../../types/visualization'
import {
  packPoints,
  resolveVisual,
  setPointVisuals,
  type PointBuffers,
  type PointVisual,
  type VisualContext,
} from '../webgl/pointBuffers'
import { drawWebglPoints, type WebglPointLayer } from './webglScatterplot'

/** Unbrushed tour points are drawn a little faded, as in the SVG tour */
export const TOUR_POINT_OPACITY = 0.6
const DEFAULT_RADIUS = 3

/** Everything that decides how each tour point looks, indexed by row */
export interface TourPointStyle {
  brushedIds: readonly number[]
  brushStyles?: ReadonlyMap<number, BrushStyle>
  colours?: readonly string[]
  radii?: readonly number[]
  glyphs?: readonly (DataPoint['glyph'])[]
  filled?: readonly boolean[]
}

/** A WebGL tour layer: positions are written per frame, looks only when they change */
export interface TourWebgl {
  /** Current screen position of each point, in row order */
  positions: () => [number, number][]
  /** Place the projected points on the screen and redraw */
  place: (projected: readonly number[][], toScreen: (value: number) => number) => void
  /** Repack the looks after a brush or encoding change, keeping the positions */
  setStyle: (style: TourPointStyle) => void
  cleanup: () => void
}

/** The look of every tour point for the given brushes and encodings */
export function tourVisuals(count: number, style: TourPointStyle): PointVisual[] {
  const context: VisualContext = {
    brushedIds: new Set(style.brushedIds),
    brushStyles: style.brushStyles,
    pointOpacity: TOUR_POINT_OPACITY,
    colourOf: (point) => style.colours?.[point.index] ?? DEFAULT_FILL,
    radiusOf: (point) => style.radii?.[point.index] ?? DEFAULT_RADIUS,
  }
  return Array.from({ length: count }, (_, index) =>
    resolveVisual(
      { index, x: 0, y: 0, glyph: style.glyphs?.[index], filled: style.filled?.[index] },
      context
    )
  )
}

/** Read the positions out of the buffers as [x, y] pairs, in row order */
export function readPositions(buffers: PointBuffers): [number, number][] {
  return Array.from(
    { length: buffers.count },
    (_, index) => [buffers.positions[index * 2], buffers.positions[index * 2 + 1]] as [number, number]
  )
}

/** Write each projected point's screen position into the buffers */
export function writePositions(
  buffers: PointBuffers,
  projected: readonly number[][],
  toScreen: (value: number) => number
): void {
  projected.forEach((row, index) => {
    buffers.positions[index * 2] = toScreen(row[0])
    buffers.positions[index * 2 + 1] = toScreen(row[1])
  })
}

/**
 * Draw the tour's points on a canvas inside the SVG root.
 *
 * @param svg - The tour's SVG root
 * @param size - Plot size in CSS pixels (the canvas is square)
 * @param count - Number of points
 * @param style - Brushes and encodings at creation time
 * @returns The tour layer, or null when WebGL 2 is not available
 */
export function createTourWebgl(
  svg: d3.Selection<any, unknown, any, any>,
  size: number,
  count: number,
  style: TourPointStyle
): TourWebgl | null {
  const visuals = tourVisuals(count, style)
  const buffers = packPoints(visuals.map((visual) => ({ x: 0, y: 0, visual })))
  const layer: WebglPointLayer | null = drawWebglPoints(svg, { width: size, height: size }, buffers)
  if (!layer) return null

  return {
    positions: () => readPositions(buffers),
    place: (projected, toScreen) => {
      writePositions(buffers, projected, toScreen)
      layer.redraw(buffers)
    },
    setStyle: (next) => {
      setPointVisuals(buffers, tourVisuals(count, next))
      layer.redraw(buffers)
    },
    cleanup: () => layer.cleanup(),
  }
}
