/**
 * Shared drawing for 2-D embeddings (t-SNE, UMAP)
 */

import * as d3 from 'd3'

const DEFAULT_SIZE = 480
const MARGIN = 20
const POINT_RADIUS = 3

/**
 * Draw embedded points as a scatterplot inside an SVG, replacing anything already drawn.
 * Each point is [x, y]; the axes are fitted to the points' extent.
 */
export function drawEmbedding(
  svg: SVGSVGElement,
  points: number[][],
  size: number = DEFAULT_SIZE
): void {
  const selection = d3.select(svg)
  selection.selectAll('*').remove()

  if (points.length === 0) return

  const innerSize = size - 2 * MARGIN
  const xExtent = d3.extent(points, (point) => point[0]) as [number, number]
  const yExtent = d3.extent(points, (point) => point[1]) as [number, number]
  const x = d3.scaleLinear().domain(xExtent).nice().range([MARGIN, MARGIN + innerSize])
  const y = d3.scaleLinear().domain(yExtent).nice().range([MARGIN + innerSize, MARGIN])

  selection
    .selectAll('circle')
    .data(points)
    .join('circle')
    .attr('cx', (point) => x(point[0]))
    .attr('cy', (point) => y(point[1]))
    .attr('r', POINT_RADIUS)
    .attr('fill', '#3b82f6')
    .attr('opacity', 0.6)
}
