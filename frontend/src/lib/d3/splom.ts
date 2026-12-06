/**
 * D3 Scatterplot Matrix (SPLOM) Rendering
 *
 * Renders a grid of scatterplots showing all pairwise relationships
 * between dimensions. Diagonal shows variable names.
 *
 * Importers: SPLOM.tsx component
 * Affected API: renderSPLOM function for D3-based scatterplot matrix visualization
 * Data schemas: SPLOMDataPoint {index, values, color?, size?}, SPLOMConfig {dimensions, brushedIndices, colorColumn?, sizeColumn?, onBrush?}
 * User instruction: "Start SPLOM now"
 */

import * as d3 from 'd3'
import { attachNearestPointTooltip, createTooltipUpdater, type TooltipState } from './tooltip'
import { markerPath, placeMarker } from '../glyph'
import { DEFAULT_BRUSH_STYLE, type BrushStyle } from '../brushes'
import { DEFAULT_THEME, categoricalScale, type Theme } from '../theme'

export interface SPLOMDataPoint {
  index: number
  values: Record<string, number>
  color?: string | number
  size?: number
  glyph?: 'circle' | 'square' | 'triangle' | 'diamond' // shape of the marker
  filled?: boolean // filled (true) or hollow (false)
}

export interface SPLOMConfig {
  dimensions: string[] // Column names to display
  brushedIndices: number[] // Highlighted row indices
  brushStyles?: Map<number, BrushStyle> // The brush style of each brushed row
  colorColumn?: string
  sizeColumn?: string
  onBrush?: (indices: number[]) => void
  onTooltipChange?: (state: TooltipState) => void
  theme?: Theme // plot styling; DEFAULT_THEME when not given
  cellSize?: number // width and height of each cell in pixels; DEFAULT_SPLOM_CELL when not given
}

/** Cell size when the caller gives none */
export const DEFAULT_SPLOM_CELL = 150
/** Space round the matrix for column names */
export const SPLOM_PADDING = 20

/**
 * Render scatterplot matrix
 */
export function renderSPLOM(
  svg: SVGSVGElement,
  data: SPLOMDataPoint[],
  config: SPLOMConfig
): () => void {
  const { dimensions } = config
  const n = dimensions.length
  const size = config.cellSize ?? DEFAULT_SPLOM_CELL
  const padding = SPLOM_PADDING
  const width = size * n + padding * 2
  const height = size * n + padding * 2

  // Clear previous render
  d3.select(svg).selectAll('*').remove()

  if (data.length === 0 || dimensions.length === 0) {
    return () => {}
  }

  const container = d3
    .select(svg)
    .attr('width', width)
    .attr('height', height)
    .append('g')
    .attr('transform', `translate(${padding},${padding})`)

  // Create scales for each dimension
  const scales: Record<string, d3.ScaleLinear<number, number>> = {}
  dimensions.forEach((dim) => {
    const values = data.map((d) => d.values[dim])
    const extent = d3.extent(values) as [number, number]
    scales[dim] = d3.scaleLinear().domain(extent).range([size, 0]).nice()
  })

  const theme = config.theme ?? DEFAULT_THEME

  // Create brushed set for fast lookup
  const brushedSet = new Set(config.brushedIndices)

  // Create color scale for categorical encoding
  let colorScale: d3.ScaleOrdinal<string, string> | undefined
  if (config.colorColumn) {
    const colorValues = Array.from(new Set(data.map((d) => String(d.color))))
    colorScale = categoricalScale(theme, colorValues)
  }

  // Create size scale for numeric encoding
  let sizeScale: d3.ScaleLinear<number, number> | undefined
  if (config.sizeColumn) {
    const sizeExtent = d3.extent(data, (d) => d.size || 0) as [number, number]
    sizeScale = d3.scaleLinear().domain(sizeExtent).range([2, 6])
  }

  // One shared tooltip updater for every cell
  const emitTooltip = config.onTooltipChange
    ? createTooltipUpdater(config.onTooltipChange)
    : undefined

  // Create grid of scatterplots
  dimensions.forEach((yDim, i) => {
    dimensions.forEach((xDim, j) => {
      const cell = container
        .append('g')
        .attr('transform', `translate(${j * size},${i * size})`)

      // Draw cell background
      cell
        .append('rect')
        .attr('width', size)
        .attr('height', size)
        .attr('fill', theme.colours.background)
        .attr('stroke', theme.colours.panelBorder)

      // Diagonal: show variable name
      if (i === j) {
        cell
          .append('text')
          .attr('x', size / 2)
          .attr('y', size / 2)
          .attr('text-anchor', 'middle')
          .attr('dominant-baseline', 'middle')
          .attr('fill', theme.colours.text)
          .style('font-size', `${theme.fonts.title}px`)
          .style('font-weight', theme.fonts.titleWeight)
          .text(dimensions[i])
        return
      }

      // Off-diagonal: draw scatterplot
      const xScale = scales[xDim]
      const yScale = scales[yDim]

      // Draw points
      // Each point is a marker: shape and fill come from the shared encodings
      const radiusOf = (d: SPLOMDataPoint) => (sizeScale && d.size !== undefined ? sizeScale(d.size) : 2)
      const colorOf = (d: SPLOMDataPoint) =>
        colorScale && d.color !== undefined ? colorScale(String(d.color)) : theme.colours.point
      // A brushed point takes its brush's style; an unbrushed point keeps its column styling
      const brushStyleOf = (d: SPLOMDataPoint) =>
        brushedSet.has(d.index) ? (config.brushStyles?.get(d.index) ?? DEFAULT_BRUSH_STYLE) : null
      const shapeOf = (d: SPLOMDataPoint) => brushStyleOf(d)?.shape ?? d.glyph ?? 'circle'
      const isFilled = (d: SPLOMDataPoint) => brushStyleOf(d)?.filled ?? d.filled !== false
      const points = cell
        .selectAll<SVGPathElement, SPLOMDataPoint>('.point')
        .data(data)
        .join('path')
        .attr('class', 'point')
        .each(function (d) {
          placeMarker(this, xScale(d.values[xDim]), yScale(d.values[yDim]))
        })
        .attr('d', (d) => markerPath(shapeOf(d), radiusOf(d)))
        .attr('fill', (d) => {
          const brush = brushStyleOf(d)
          if (brush) return brush.filled ? brush.colour : 'none'
          return isFilled(d) ? colorOf(d) : 'none'
        })
        .attr('stroke', (d) => {
          const brush = brushStyleOf(d)
          if (brush) return brush.colour
          return isFilled(d) ? 'none' : colorOf(d)
        })
        .attr('stroke-width', 1)
        .attr('opacity', (d) => (brushedSet.has(d.index) ? 0.9 : 0.6))

      // Add brush to this cell
      const brush = d3
        .brush()
        .extent([
          [0, 0],
          [size, size],
        ])
        .on('end', (event) => {
          if (!config.onBrush) return
          if (!event.selection) {
            // No selection - clear brush
            return
          }

          const [[x0, y0], [x1, y1]] = event.selection as [[number, number], [number, number]]

          // Find points within brush
          const selected = data.filter((d) => {
            const x = xScale(d.values[xDim])
            const y = yScale(d.values[yDim])
            return x >= x0 && x <= x1 && y >= y0 && y <= y1
          })

          config.onBrush(selected.map((d) => d.index))
        })

      cell.append('g').attr('class', 'brush').call(brush)

      // Hover tooltips show every dimension plus encoded color/size.
      // They listen on the brush overlay because it covers the points.
      if (emitTooltip) {
        attachNearestPointTooltip(
          cell.select('.brush .overlay'),
          points,
          cell.node() as Element,
          {
            getData: (d: SPLOMDataPoint) => ({
              ...d.values,
              ...(d.color !== undefined && config.colorColumn ? { [config.colorColumn]: d.color } : {}),
              ...(d.size !== undefined && config.sizeColumn ? { [config.sizeColumn]: d.size } : {}),
            }),
            getIndex: (d: SPLOMDataPoint) => d.index,
          },
          emitTooltip
        )
      }
    })
  })

  // Cleanup function
  return () => {
    d3.select(svg).selectAll('*').remove()
  }
}
