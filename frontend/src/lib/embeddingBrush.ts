/**
 * Brushing for 2-D embedding plots (PCA, t-SNE, UMAP, grand tour)
 *
 * Each point's index is its row number in the dataset, so a brushed index means
 * the same row in every other view.
 */

import * as d3 from 'd3'
import { markerPath, markerPosition } from './glyph'
import type { Glyph } from './encodings'

export const DEFAULT_FILL = '#3b82f6'
export const BRUSHED_FILL = '#f59e0b'
const BRUSHED_STROKE = '#d97706'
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

  markers
    .attr('d', (_, index) =>
      markerPath(style.glyphs?.[index] ?? 'circle', style.radii?.[index] ?? DEFAULT_RADIUS)
    )
    .attr('fill', (_, index) => {
      if (brushed.has(index)) return isFilled(index) ? BRUSHED_FILL : 'none'
      return isFilled(index) ? colorOf(index) : 'none'
    })
    .attr('stroke', (_, index) => {
      if (brushed.has(index)) return BRUSHED_STROKE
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
        return
      }
      const positions = markers.nodes().map((node) => markerPosition(node))
      onBrushEnd(indicesInBox(positions, selection))
    })

  const layer = d3.select(container).append('g').attr('class', 'brush').call(brush)
  return () => {
    layer.remove()
  }
}
