/**
 * WebGL point buffers
 *
 * Decides how each scatterplot point looks (colour, size, shape, fill, opacity) and packs
 * the results into typed arrays for the WebGL renderer. The rules match the SVG scatterplot:
 * a brushed point takes its brush's style, an unbrushed point keeps its column styling.
 */

import * as d3 from 'd3'
import type { DataPoint } from '../../types/visualization'
import { DEFAULT_BRUSH_STYLE, type BrushStyle } from '../brushes'

/** Above this many rows the scatterplot draws with WebGL instead of SVG */
export const WEBGL_POINT_THRESHOLD = 10000

/** Shape codes the fragment shader understands */
export const SHAPE_CODES = { circle: 0, square: 1, triangle: 2, diamond: 3 } as const
export type ShapeName = keyof typeof SHAPE_CODES

/** Whether a dataset of this many rows should be drawn with WebGL */
export function usesWebgl(rowCount: number): boolean {
  return rowCount > WEBGL_POINT_THRESHOLD
}

/** The look of one point, resolved from its data and the current brushes */
export interface PointVisual {
  colour: string
  radius: number
  shape: ShapeName
  filled: boolean
  opacity: number
}

/** Inputs that the look of every point depends on */
export interface VisualContext {
  brushedIds: ReadonlySet<number>
  brushStyles?: ReadonlyMap<number, BrushStyle>
  pointOpacity: number
  colourOf: (point: DataPoint) => string
  radiusOf: (point: DataPoint) => number
}

/** Typed arrays the renderer uploads: positions in CSS pixels, colours as RGBA in 0–1 */
export interface PointBuffers {
  count: number
  positions: Float32Array
  colours: Float32Array
  radii: Float32Array
  shapes: Float32Array
  filled: Float32Array
}

/** A point with its position in CSS pixels and its resolved look */
export interface PlacedPoint {
  x: number
  y: number
  visual: PointVisual
}

/** The look of one point; a brushed point uses its brush style */
export function resolveVisual(point: DataPoint, context: VisualContext): PointVisual {
  const brushed = context.brushedIds.has(point.index)
  const brush = brushed ? (context.brushStyles?.get(point.index) ?? DEFAULT_BRUSH_STYLE) : null
  return {
    colour: brush ? brush.colour : context.colourOf(point),
    radius: context.radiusOf(point),
    shape: brush?.shape ?? point.glyph ?? 'circle',
    filled: brush ? brush.filled : point.filled !== false,
    opacity: brushed ? 1 : context.pointOpacity,
  }
}

/** A CSS colour as RGBA components in 0–1; an unreadable colour falls back to black */
export function rgbaOf(colour: string, opacity: number): [number, number, number, number] {
  const parsed = d3.rgb(colour)
  if (!parsed.displayable()) return [0, 0, 0, opacity]
  return [parsed.r / 255, parsed.g / 255, parsed.b / 255, opacity]
}

/** Write each point's look into the buffers, leaving positions untouched */
export function setPointVisuals(buffers: PointBuffers, visuals: readonly PointVisual[]): void {
  // Parse each distinct colour once; a 100k-point plot has only a few colours
  const parsed = new Map<string, [number, number, number]>()
  visuals.forEach((visual, index) => {
    let rgb = parsed.get(visual.colour)
    if (!rgb) {
      const [r, g, b] = rgbaOf(visual.colour, 1)
      rgb = [r, g, b]
      parsed.set(visual.colour, rgb)
    }
    buffers.colours[index * 4] = rgb[0]
    buffers.colours[index * 4 + 1] = rgb[1]
    buffers.colours[index * 4 + 2] = rgb[2]
    buffers.colours[index * 4 + 3] = visual.opacity
    buffers.radii[index] = visual.radius
    buffers.shapes[index] = SHAPE_CODES[visual.shape]
    buffers.filled[index] = visual.filled ? 1 : 0
  })
}

/** Pack placed points into the typed arrays the renderer uploads */
export function packPoints(points: readonly PlacedPoint[]): PointBuffers {
  const count = points.length
  const buffers: PointBuffers = {
    count,
    positions: new Float32Array(count * 2),
    colours: new Float32Array(count * 4),
    radii: new Float32Array(count),
    shapes: new Float32Array(count),
    filled: new Float32Array(count),
  }
  points.forEach(({ x, y }, index) => {
    buffers.positions[index * 2] = x
    buffers.positions[index * 2 + 1] = y
  })
  setPointVisuals(buffers, points.map((point) => point.visual))
  return buffers
}
