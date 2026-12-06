/**
 * D3 Parallel Coordinates Rendering
 *
 * Renders a parallel coordinates plot where each vertical axis represents
 * a dimension (column) and each data row is a polyline connecting values.
 */

import * as d3 from 'd3'
import { attachNearestLineTooltip, createTooltipUpdater, type TooltipState } from './tooltip'
import { markerPath, placeMarker } from '../glyph'
import { DEFAULT_BRUSH_STYLE, type BrushStyle } from '../brushes'
import { DEFAULT_THEME, categoricalScale, type Theme } from '../theme'

const GLYPH_RADIUS = 3

export interface ParallelCoordinatesDataPoint {
  index: number
  values: Record<string, number>
  color?: string | number
  size?: number
  glyph?: 'circle' | 'square' | 'triangle' | 'diamond' // marker drawn where the line starts
  filled?: boolean // hollow rows are drawn as dashed lines
}

export interface ParallelCoordinatesConfig {
  dimensions: string[] // Column names to display as axes
  brushedIndices: number[] // Highlighted row indices
  brushStyles?: Map<number, BrushStyle> // The brush style of each brushed row
  colorColumn?: string
  sizeColumn?: string
  onBrush?: (indices: number[]) => void
  onTooltipChange?: (state: TooltipState) => void
  theme?: Theme // plot styling; DEFAULT_THEME when not given
}

/**
 * Render parallel coordinates plot
 */
export function renderParallelCoordinates(
  svg: SVGSVGElement,
  data: ParallelCoordinatesDataPoint[],
  config: ParallelCoordinatesConfig
): () => void {
  const margin = { top: 30, right: 20, bottom: 10, left: 20 }
  const width = svg.clientWidth - margin.left - margin.right
  const height = svg.clientHeight - margin.top - margin.bottom

  // Clear previous render
  d3.select(svg).selectAll('*').remove()

  if (data.length === 0 || config.dimensions.length === 0) {
    return () => {}
  }

  const container = d3
    .select(svg)
    .append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`)

  // X scale: position of each dimension axis
  const xScale = d3
    .scalePoint()
    .domain(config.dimensions)
    .range([0, width])
    .padding(0.1)

  // Y scales: one per dimension
  const yScales: Record<string, d3.ScaleLinear<number, number>> = {}
  config.dimensions.forEach((dim) => {
    const values = data.map((d) => d.values[dim])
    const extent = d3.extent(values) as [number, number]
    yScales[dim] = d3.scaleLinear().domain(extent).range([height, 0])
  })

  // Line generator
  const line = d3
    .line<[string, number]>()
    .x((d) => xScale(d[0])!)
    .y((d) => yScales[d[0]](d[1]))

  const theme = config.theme ?? DEFAULT_THEME

  // Create brushed set for fast lookup
  const brushedSet = new Set(config.brushedIndices)
  // A brushed row takes its brush's style; an unbrushed row keeps its column styling
  const brushStyleOf = (d: ParallelCoordinatesDataPoint) =>
    brushedSet.has(d.index) ? (config.brushStyles?.get(d.index) ?? DEFAULT_BRUSH_STYLE) : null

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
    sizeScale = d3.scaleLinear().domain(sizeExtent).range([1, 3])
  }

  // Draw lines (polylines for each data row)
  container
    .append('g')
    .attr('class', 'lines')
    .selectAll('path')
    .data(data)
    .join('path')
    .attr('d', (d) => {
      const points: [string, number][] = config.dimensions.map((dim) => [
        dim,
        d.values[dim],
      ])
      return line(points)
    })
    .attr('fill', 'none')
    .attr('stroke', (d) => {
      // A brushed row takes its brush's colour
      const brush = brushStyleOf(d)
      if (brush) return brush.colour
      // Use color scale if available
      if (colorScale && d.color !== undefined) {
        return colorScale(String(d.color))
      }
      return theme.colours.point
    })
    .attr('stroke-width', (d) => {
      if (brushedSet.has(d.index)) return 2
      // Use size scale if available
      if (sizeScale && d.size !== undefined) {
        return sizeScale(d.size)
      }
      return 1
    })
    .attr('opacity', (d) => (brushedSet.has(d.index) ? 0.9 : 0.3))
    .style('cursor', 'pointer')

  // Hollow rows are dashed. Each row's glyph is drawn where its line starts, on the first axis.
  container
    .selectAll<SVGPathElement, ParallelCoordinatesDataPoint>('.lines path')
    .attr('stroke-dasharray', (d) => (d.filled === false ? '4 3' : null))

  const firstDimension = config.dimensions[0]
  const colorOfRow = (d: ParallelCoordinatesDataPoint) =>
    colorScale && d.color !== undefined ? colorScale(String(d.color)) : theme.colours.point
  container
    .append('g')
    .attr('class', 'line-glyphs')
    .selectAll<SVGPathElement, ParallelCoordinatesDataPoint>('path')
    .data(data)
    .join('path')
    .each(function (d) {
      placeMarker(this, xScale(firstDimension) ?? 0, yScales[firstDimension](d.values[firstDimension]))
    })
    .attr('d', (d) => markerPath(brushStyleOf(d)?.shape ?? d.glyph ?? 'circle', GLYPH_RADIUS))
    .attr('fill', (d) => {
      const brush = brushStyleOf(d)
      if (brush) return brush.filled ? brush.colour : 'none'
      return d.filled === false ? 'none' : colorOfRow(d)
    })
    .attr('stroke', (d) => {
      const brush = brushStyleOf(d)
      if (brush) return brush.colour
      return colorOfRow(d)
    })
    .attr('opacity', (d) => (brushedSet.has(d.index) ? 0.9 : 0.6))

  // Draw axes
  const axes = container
    .append('g')
    .attr('class', 'axes')
    .selectAll('g')
    .data(config.dimensions)
    .join('g')
    .attr('transform', (d) => `translate(${xScale(d)},0)`)

  // Axis lines
  axes
    .append('line')
    .attr('y1', 0)
    .attr('y2', height)
    .attr('stroke', theme.colours.axisStrong)
    .attr('stroke-width', 1)

  // Axis labels
  axes
    .append('text')
    .attr('y', -10)
    .attr('text-anchor', 'middle')
    .attr('fill', theme.colours.textStrong)
    .style('font-size', `${theme.fonts.title}px`)
    .style('font-weight', theme.fonts.titleWeight)
    .text((d) => d)

  // Axis brushes (for filtering on each dimension)
  const brushes: Map<string, d3.BrushBehavior<unknown>> = new Map()
  const brushGroups: Map<string, SVGGElement> = new Map()

  axes.each(function (dim) {
    const axis = d3.select(this)

    const brush = d3
      .brushY()
      .extent([
        [-30, 0],
        [30, height],
      ])
      .on('end', () => {
        if (!config.onBrush) return

        // Collect all active brush selections
        const selections = new Map<string, [number, number]>()
        brushGroups.forEach((brushEl, d) => {
          const selection = d3.brushSelection(brushEl) as [number, number] | null
          if (selection) {
            const yScale = yScales[d]
            selections.set(d, [yScale.invert(selection[1]), yScale.invert(selection[0])])
          }
        })

        // Filter data based on all active brushes
        const filtered = data.filter((row) => {
          return Array.from(selections.entries()).every(([dim, [min, max]]) => {
            const value = row.values[dim]
            return value >= min && value <= max
          })
        })

        config.onBrush(filtered.map((d) => d.index))
      })

    brushes.set(dim, brush)
    const brushGroup = axis.append('g').attr('class', 'brush').call(brush)
    brushGroups.set(dim, brushGroup.node() as SVGGElement)
  })

  // Hover tooltips: the brush strips cover only the axes, so hit-test the lines from the container
  let tooltipCleanup: (() => void) | undefined
  if (config.onTooltipChange) {
    const hoverLines = data.map((row) => ({
      datum: row,
      points: config.dimensions.map((dim): [number, number] => [
        xScale(dim) ?? 0,
        yScales[dim](row.values[dim]),
      ]),
    }))

    tooltipCleanup = attachNearestLineTooltip(
      container,
      container.node() as Element,
      hoverLines,
      {
        getData: (d: ParallelCoordinatesDataPoint) => {
          // Return all dimension values plus color/size if present
          const result: Record<string, string | number> = { ...d.values }
          if (d.color !== undefined && config.colorColumn) {
            result[config.colorColumn] = d.color
          }
          if (d.size !== undefined && config.sizeColumn) {
            result[config.sizeColumn] = d.size
          }
          return result
        },
        getIndex: (d: ParallelCoordinatesDataPoint) => d.index,
      },
      createTooltipUpdater(config.onTooltipChange)
    )
  }

  // Cleanup function
  return () => {
    if (tooltipCleanup) {
      tooltipCleanup()
    }
    d3.select(svg).selectAll('*').remove()
  }
}
