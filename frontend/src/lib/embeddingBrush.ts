/**
 * Brushing for 2-D embedding plots (PCA, t-SNE, UMAP, grand tour)
 *
 * Each point's index is its row number in the dataset, so a brushed index means
 * the same row in every other view.
 */

import * as d3 from 'd3'

export const DEFAULT_FILL = '#3b82f6'
export const BRUSHED_FILL = '#f59e0b'
const BRUSHED_STROKE = '#d97706'

export type Box = [[number, number], [number, number]]

/** Indices of the positions inside the box, edges included */
export function indicesInBox(positions: [number, number][], box: Box): number[] {
  const [[x0, y0], [x1, y1]] = box
  return positions.flatMap(([x, y], index) => (x >= x0 && x <= x1 && y >= y0 && y <= y1 ? [index] : []))
}

/** Colour the brushed points; index i is the point's row number */
export function highlightPoints(
  circles: d3.Selection<SVGCircleElement, any, any, any>,
  brushedIds: number[]
): void {
  const brushed = new Set(brushedIds)
  circles
    .attr('fill', (_, index) => (brushed.has(index) ? BRUSHED_FILL : DEFAULT_FILL))
    .attr('stroke', (_, index) => (brushed.has(index) ? BRUSHED_STROKE : 'none'))
    .attr('opacity', (_, index) => (brushed.has(index) ? 1 : 0.6))
}

/**
 * Add a rectangular brush over the circles. When a brush ends, reports the
 * indices of the circles inside it. Clicking without dragging reports [].
 *
 * @param container - Element the circles are drawn in (same coordinate system)
 * @param circles - The point circles, in row order
 * @param extent - Width and height of the drawing area
 * @param onBrushEnd - Called with the selected row indices
 * @returns Cleanup function that removes the brush
 */
export function attachEmbeddingBrush(
  container: Element,
  circles: d3.Selection<SVGCircleElement, any, any, any>,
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
      const positions = circles
        .nodes()
        .map((node) => [Number(node.getAttribute('cx')), Number(node.getAttribute('cy'))] as [number, number])
      onBrushEnd(indicesInBox(positions, selection))
    })

  const layer = d3.select(container).append('g').attr('class', 'brush').call(brush)
  return () => {
    layer.remove()
  }
}
