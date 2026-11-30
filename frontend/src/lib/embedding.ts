/**
 * Shared drawing for 2-D embeddings (t-SNE, UMAP)
 */

import * as d3 from 'd3'
import { attachEmbeddingBrush, highlightPoints } from './embeddingBrush'
import { placeMarker } from './glyph'
import type { Glyph } from './encodings'
import type { BrushStyle } from './brushes'

const DEFAULT_SIZE = 480
const MARGIN = 20

export interface EmbeddingOptions {
  brushedIds?: number[] // row indices to highlight
  onBrushEnd?: (indices: number[]) => void // called with the rows a brush selects
  colors?: string[] // each point's colour, in row order
  radii?: number[] // each point's radius, in row order
  glyphs?: Glyph[] // each point's shape, in row order
  filled?: boolean[] // each point filled or hollow, in row order
  brushStyles?: Map<number, BrushStyle> // the brush style of each brushed row
}

/**
 * Draw embedded points as a scatterplot inside an SVG, replacing anything already drawn.
 * Each point is [x, y]; the axes are fitted to the points' extent.
 * With onBrushEnd, the plot can be brushed to select rows.
 */
export function drawEmbedding(
  svg: SVGSVGElement,
  points: number[][],
  size: number = DEFAULT_SIZE,
  options: EmbeddingOptions = {}
): void {
  const selection = d3.select(svg)
  selection.selectAll('*').remove()

  if (points.length === 0) return

  const innerSize = size - 2 * MARGIN
  const xExtent = d3.extent(points, (point) => point[0]) as [number, number]
  const yExtent = d3.extent(points, (point) => point[1]) as [number, number]
  const x = d3.scaleLinear().domain(xExtent).nice().range([MARGIN, MARGIN + innerSize])
  const y = d3.scaleLinear().domain(yExtent).nice().range([MARGIN + innerSize, MARGIN])

  const markers = selection
    .selectAll<SVGPathElement, number[]>('path')
    .data(points)
    .join('path')
    .each(function (point) {
      placeMarker(this, x(point[0]), y(point[1]))
    })

  highlightPoints(markers, options.brushedIds ?? [], {
    colors: options.colors,
    radii: options.radii,
    glyphs: options.glyphs,
    filled: options.filled,
    brushStyles: options.brushStyles,
  })

  if (options.onBrushEnd) {
    attachEmbeddingBrush(svg, markers, [size, size], options.onBrushEnd)
  }
}
