/**
 * Brushing for 2-D embedding plots (PCA, t-SNE, UMAP, grand tour)
 *
 * Each point's index is its row number in the dataset, so a brushed index means
 * the same row in every other view.
 */

import * as d3 from 'd3'
import { markerPath, markerPosition } from './glyph'
import type { Glyph } from './encodings'
import { DEFAULT_BRUSH_STYLE, type BrushStyle } from './brushes'
import { DEFAULT_THEME } from './theme'

export const DEFAULT_FILL = DEFAULT_THEME.colours.point
export const BRUSHED_FILL = DEFAULT_THEME.colours.brushed
const DEFAULT_RADIUS = 3
const OUTLINE_WIDTH = 1.5

export type Box = [[number, number], [number, number]]

/** Indices of the positions inside the box, edges included */
export function indicesInBox(positions: [number, number][], box: Box): number[] {
  const [[x0, y0], [x1, y1]] = box
  return positions.flatMap(([x, y], index) => (x >= x0 && x <= x1 && y >= y0 && y <= y1 ? [index] : []))
}

export interface PointStyle {
  colors?: string[] // each point's colour, in row order
  radii?: number[] // each point's radius, in row order
  glyphs?: Glyph[] // each point's shape, in row order
  filled?: boolean[] // each point filled (true) or hollow (false), in row order
  brushStyles?: Map<number, BrushStyle> // the brush style of each brushed row
}

/**
 * Draw the markers: shape, size, colour and filled or hollow for each point.
 * Brushed points are amber. Index i is the point's row number.
 */
export function highlightPoints(
  markers: d3.Selection<SVGPathElement, any, any, any>,
  brushedIds: number[],
  style: PointStyle = {}
): void {
  const brushed = new Set(brushedIds)
  const colorOf = (index: number) => style.colors?.[index] ?? DEFAULT_FILL
  const isFilled = (index: number) => style.filled?.[index] ?? true
  // A brushed row takes its brush's style; a brushed row with no style gets the default brush look
  const brushStyleOf = (index: number): BrushStyle | null =>
    brushed.has(index) ? (style.brushStyles?.get(index) ?? DEFAULT_BRUSH_STYLE) : null
  const shapeOf = (index: number): Glyph => brushStyleOf(index)?.shape ?? style.glyphs?.[index] ?? 'circle'

  markers
    .attr('d', (_, index) =>
      markerPath(shapeOf(index), style.radii?.[index] ?? DEFAULT_RADIUS)
    )
    .attr('fill', (_, index) => {
      const brush = brushStyleOf(index)
      if (brush) return brush.filled ? brush.colour : 'none'
      return isFilled(index) ? colorOf(index) : 'none'
    })
    .attr('stroke', (_, index) => {
      const brush = brushStyleOf(index)
      if (brush) return brush.colour
      return isFilled(index) ? 'none' : colorOf(index)
    })
    .attr('stroke-width', OUTLINE_WIDTH)
    .attr('opacity', (_, index) => (brushed.has(index) ? 1 : 0.6))
}

/**
 * Add a rectangular brush over the markers. When a brush ends, reports the
 * indices of the markers inside it. Clicking without dragging reports [].
 *
 * @param container - Element the markers are drawn in (same coordinate system)
 * @param markers - The point markers, in row order
 * @param extent - Width and height of the drawing area
 * @param onBrushEnd - Called with the selected row indices
 * @returns Cleanup function that removes the brush
 */
export function attachEmbeddingBrush(
  container: Element,
  markers: d3.Selection<SVGPathElement, any, any, any>,
  extent: [number, number],
  onBrushEnd: (indices: number[]) => void
): () => void {
  return attachPositionBrush(
    container,
    extent,
    () => markers.nodes().map((node) => markerPosition(node)),
    onBrushEnd
  )
}

/**
 * Like attachEmbeddingBrush, but takes the point positions from a getter, for points
 * drawn without DOM markers (such as WebGL). The getter runs when a brush ends.
 *
 * @param container - Element the brush is added to (same coordinate system as the points)
 * @param extent - Width and height of the drawing area
 * @param positionsOf - Current position of each point, in row order
 * @param onBrushEnd - Called with the selected row indices
 * @returns Cleanup function that removes the brush
 */
export function attachPositionBrush(
  container: Element,
  extent: [number, number],
  positionsOf: () => [number, number][],
  onBrushEnd: (indices: number[]) => void
): () => void {
  const [width, height] = extent
  const brush = d3
    .brush()
    .extent([
      [0, 0],
      [width, height],
    ])
    .on('end', (event: d3.D3BrushEvent<unknown>) => {
      const selection = event.selection as Box | null
      if (!selection) {
        onBrushEnd([])
      } else {
        onBrushEnd(indicesInBox(positionsOf(), selection))
      }
      // Remove the box once the user lets go. The brushed rows stay brushed.
      // Only user input sets sourceEvent, so clearing the box here does not trigger this again.
      if (event.sourceEvent) layer.call(brush.move, null)
    })

  const layer = d3.select(container).append('g').attr('class', 'brush').call(brush)
  return () => {
    layer.remove()
  }
}
