/**
 * D3.js Brushing Behavior
 *
 * Implements rectangular brush selection for scatterplots.
 * Integrates with the scatterplot rendering to enable point selection.
 */

import * as d3 from 'd3'
import type { DataPoint } from '../../types/visualization'
import { DEFAULT_THEME, type Theme } from '../theme'

export interface BrushOptions {
  width: number
  height: number
  margin: {
    top: number
    right: number
    bottom: number
    left: number
  }
  xScale: d3.ScaleLinear<number, number>
  yScale: d3.ScaleLinear<number, number>
  data: DataPoint[]
  onBrushEnd: (selectedIndices: number[]) => void
  theme?: Theme
}

/**
 * Setup brush behavior on a scatterplot
 *
 * @param svg - SVG element containing the scatterplot
 * @param options - Brush configuration
 * @returns Cleanup function to remove brush
 */
export function setupBrush(
  svg: SVGSVGElement,
  options: BrushOptions
): () => void {
  const { width, height, margin, xScale, yScale, data, onBrushEnd, theme = DEFAULT_THEME } = options

  // Calculate inner dimensions
  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom

  // Select the main group (created by renderScatterplot)
  const svgSelection = d3.select(svg)
  const g = svgSelection.select('g')

  // Create brush
  const brush = d3
    .brush()
    .extent([
      [0, 0],
      [innerWidth, innerHeight],
    ])
    .on('end', (event: d3.D3BrushEvent<unknown>) => {
      // Get brush selection
      const selection = event.selection as [[number, number], [number, number]] | null

      // If no selection (brush was cleared), return empty array
      if (!selection) {
        onBrushEnd([])
        return
      }

      // Extract brush bounds
      const [[x0, y0], [x1, y1]] = selection

      // Find points within the brush
      const selectedIndices = data
        .map((d, i) => {
          const x = xScale(d.x)
          const y = yScale(d.y)

          // Check if point is within brush bounds
          if (x >= x0 && x <= x1 && y >= y0 && y <= y1) {
            return i
          }
          return -1
        })
        .filter((i) => i !== -1)

      // Call the callback with selected indices
      onBrushEnd(selectedIndices)
    })

  // Append brush to the plot group
  const brushGroup = g.append('g').attr('class', 'brush').call(brush)

  // Style the brush (optional customization)
  brushGroup
    .selectAll('.selection')
    .attr('fill', theme.colours.brushArea)
    .attr('fill-opacity', 0.2)
    .attr('stroke', theme.colours.brushAreaEdge)
    .attr('stroke-width', 2)
    .attr('stroke-dasharray', '4 4')

  // Cleanup function
  return () => {
    brushGroup.remove()
  }
}

/**
 * Clear the current brush selection
 *
 * @param svg - SVG element containing the brush
 */
export function clearBrushSelection(svg: SVGSVGElement): void {
  const svgSelection = d3.select(svg)
  const brushGroup = svgSelection.select('.brush')

  if (!brushGroup.empty()) {
    brushGroup.call(d3.brush().clear as any)
  }
}
