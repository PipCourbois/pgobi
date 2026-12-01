/**
 * D3.js Scatterplot Rendering
 *
 * Pure D3 rendering functions for scatterplot visualization.
 * React controls lifecycle, D3 handles rendering.
 */

import * as d3 from 'd3'
import type { ScatterplotConfig, DataPoint } from '../../types/visualization'
import { setupBrush } from './brushing'
import { setupShapeBrush } from './shapeBrushing'
import { attachNearestPointTooltip, createTooltipUpdater } from './tooltip'
import { markerPath, placeMarker } from '../glyph'
import { DEFAULT_BRUSH_STYLE } from '../brushes'

/**
 * Render a scatterplot using D3
 *
 * @param svg - SVG element to render into
 * @param data - Array of data points
 * @param config - Scatterplot configuration
 * @returns Cleanup function
 */
export function renderScatterplot(
  svg: SVGSVGElement,
  data: DataPoint[],
  config: ScatterplotConfig
): () => void {
  const {
    width,
    height,
    margin,
    xAxis,
    yAxis,
    pointRadius,
    pointOpacity,
    brushedPointIds,
    onBrushEnd,
    onTooltipChange,
    brushShape = 'rectangle',
    brushCombine = 'add',
    onRemove,
  } = config

  // Calculate inner dimensions
  const innerWidth = width - margin.left - margin.right
  const innerHeight = height - margin.top - margin.bottom

  // Select the SVG and clear previous content
  const svgSelection = d3.select(svg)
  svgSelection.selectAll('*').remove()

  // Create main group with margins
  const g = svgSelection
    .append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`)

  // Create scales
  const xScale = d3
    .scaleLinear()
    .domain(xAxis.domain || d3.extent(data, (d) => d.x) as [number, number])
    .range([0, innerWidth])
    .nice()

  const yScale = d3
    .scaleLinear()
    .domain(yAxis.domain || d3.extent(data, (d) => d.y) as [number, number])
    .range([innerHeight, 0])
    .nice()

  // Create set of brushed indices for fast lookup
  const brushedSet = new Set(brushedPointIds || [])

  // Create color scale for categorical encoding
  let colorScale: d3.ScaleOrdinal<string, string> | undefined
  if (config.colorEncoding && config.colorEncoding.column) {
    const colorValues = Array.from(new Set(data.map((d) => String(d.color))))
    colorScale = d3.scaleOrdinal(d3.schemeCategory10).domain(colorValues)
  }

  // Create size scale for numeric encoding
  let sizeScale: d3.ScaleLinear<number, number> | undefined
  if (config.sizeEncoding && config.sizeEncoding.column) {
    const sizeExtent = d3.extent(data, (d) => d.size || 0) as [number, number]
    sizeScale = d3.scaleLinear().domain(sizeExtent).range(config.sizeEncoding.range)
  }

  // Add X axis
  const xAxisGroup = g
    .append('g')
    .attr('class', 'x-axis')
    .attr('transform', `translate(0,${innerHeight})`)
    .call(d3.axisBottom(xScale))

  // Add X axis label
  xAxisGroup
    .append('text')
    .attr('class', 'axis-label')
    .attr('x', innerWidth / 2)
    .attr('y', 40)
    .attr('fill', 'currentColor')
    .attr('text-anchor', 'middle')
    .text(xAxis.label)

  // Add Y axis
  const yAxisGroup = g
    .append('g')
    .attr('class', 'y-axis')
    .call(d3.axisLeft(yScale))

  // Add Y axis label
  yAxisGroup
    .append('text')
    .attr('class', 'axis-label')
    .attr('transform', 'rotate(-90)')
    .attr('x', -innerHeight / 2)
    .attr('y', -40)
    .attr('fill', 'currentColor')
    .attr('text-anchor', 'middle')
    .text(yAxis.label)

  // Add grid lines
  g.append('g')
    .attr('class', 'grid')
    .attr('opacity', 0.1)
    .call(
      d3
        .axisLeft(yScale)
        .tickSize(-innerWidth)
        .tickFormat(() => '')
    )

  g.append('g')
    .attr('class', 'grid')
    .attr('opacity', 0.1)
    .attr('transform', `translate(0,${innerHeight})`)
    .call(
      d3
        .axisBottom(xScale)
        .tickSize(-innerHeight)
        .tickFormat(() => '')
    )

  // Add points with brush highlighting
  // Each point is a marker: its shape and fill come from the shared encodings,
  // and its position is stored so brushing and tooltips can find it.
  const radiusOf = (d: DataPoint) =>
    sizeScale && d.size !== undefined ? sizeScale(d.size) : pointRadius
  // A brushed point takes its brush's style; an unbrushed point keeps its column styling
  const brushStyleOf = (d: DataPoint) =>
    brushedSet.has(d.index) ? (config.brushStyles?.get(d.index) ?? DEFAULT_BRUSH_STYLE) : null
  const shapeOf = (d: DataPoint) => brushStyleOf(d)?.shape ?? d.glyph ?? 'circle'
  const colorOf = (d: DataPoint) =>
    colorScale && d.color !== undefined ? colorScale(String(d.color)) : '#3b82f6'
  const isFilled = (d: DataPoint) => brushStyleOf(d)?.filled ?? d.filled !== false

  const points = g.selectAll<SVGPathElement, DataPoint>('.point')
    .data(data)
    .join('path')
    .attr('class', 'point')
    .each(function (d) {
      placeMarker(this, xScale(d.x), yScale(d.y))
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
      return isFilled(d) ? '#1e40af' : colorOf(d)
    })
    .attr('stroke-width', (d) => brushedSet.has(d.index) ? 2 : 1)
    .attr('opacity', (d) => brushedSet.has(d.index) ? 1 : pointOpacity)
    .style('cursor', 'pointer')
    .on('mouseenter', function (_, d) {
      d3.select(this).attr('d', markerPath(shapeOf(d), radiusOf(d) * 1.5)).attr('opacity', 1)
    })
    .on('mouseleave', function (_, d) {
      d3.select(this)
        .attr('d', markerPath(shapeOf(d), radiusOf(d)))
        .attr('opacity', brushedSet.has(d.index) ? 1 : pointOpacity)
    })

  // Setup brush if callback provided
  let brushCleanup: (() => void) | undefined
  // A removing selection takes its rows out of the brushes instead of adding them
  const onSelection = brushCombine === 'remove' && onRemove ? onRemove : onBrushEnd
  if (onSelection && brushShape === 'rectangle') {
    brushCleanup = setupBrush(svg, {
      width,
      height,
      margin,
      xScale,
      yScale,
      data,
      onBrushEnd: onSelection,
    })
  } else if (onSelection) {
    const positions = data.map((d) => [xScale(d.x), yScale(d.y)] as [number, number])
    brushCleanup = setupShapeBrush(g as unknown as d3.Selection<SVGGElement, unknown, null, undefined>, {
      shape: brushShape === 'lasso' ? 'lasso' : 'polygon',
      width: innerWidth,
      height: innerHeight,
      positions,
      onShape: onSelection,
    })
  }

  // Setup tooltip after the brush: its overlay covers the points, so hover is hit-tested from it
  let tooltipCleanup: (() => void) | undefined
  if (onTooltipChange) {
    const hoverTarget: d3.Selection<any, any, any, any> = onSelection
      ? d3.select(svg).select(brushShape === 'rectangle' ? '.brush .overlay' : '.shape-capture')
      : points
    tooltipCleanup = attachNearestPointTooltip(
      hoverTarget,
      points,
      g.node() as Element,
      {
        getData: (d: DataPoint) => {
          // Return all properties except internal ones
          const { index, x, y, color, size, glyph, filled, ...rest } = d
          return {
            [xAxis.label]: x,
            [yAxis.label]: y,
            ...(color !== undefined && config.colorEncoding ? { [config.colorEncoding.column || 'Color']: color } : {}),
            ...(size !== undefined && config.sizeEncoding ? { [config.sizeEncoding.column || 'Size']: size } : {}),
            ...rest
          }
        },
        getIndex: (d: DataPoint) => d.index,
      },
      createTooltipUpdater(onTooltipChange)
    )
  }

  // Cleanup function
  return () => {
    if (tooltipCleanup) {
      tooltipCleanup()
    }
    if (brushCleanup) {
      brushCleanup()
    }
    svgSelection.selectAll('*').remove()
  }
}

/**
 * Update scatterplot with new data
 * (Transition-based update for smooth animations)
 */
export function updateScatterplot(
  svg: SVGSVGElement,
  data: DataPoint[],
  config: ScatterplotConfig
): void {
  const { margin, pointRadius, pointOpacity } = config
  const innerWidth = config.width - margin.left - margin.right
  const innerHeight = config.height - margin.top - margin.bottom

  const svgSelection = d3.select(svg)
  const g = svgSelection.select('g')

  // Update scales
  const xScale = d3
    .scaleLinear()
    .domain(config.xAxis.domain || d3.extent(data, (d) => d.x) as [number, number])
    .range([0, innerWidth])
    .nice()

  const yScale = d3
    .scaleLinear()
    .domain(config.yAxis.domain || d3.extent(data, (d) => d.y) as [number, number])
    .range([innerHeight, 0])
    .nice()

  // Update axes with transition
  g.select('.x-axis')
    .transition()
    .duration(300)
    .call(d3.axisBottom(xScale) as any)

  g.select('.y-axis')
    .transition()
    .duration(300)
    .call(d3.axisLeft(yScale) as any)

  // Update points with transition
  g.selectAll('.point')
    .data(data)
    .join(
      (enter) =>
        enter
          .append('circle')
          .attr('class', 'point')
          .attr('cx', (d) => xScale(d.x))
          .attr('cy', (d) => yScale(d.y))
          .attr('r', 0)
          .attr('fill', '#3b82f6')
          .attr('stroke', '#1e40af')
          .attr('stroke-width', 1)
          .attr('opacity', 0)
          .style('cursor', 'pointer')
          .call((enter) =>
            enter
              .transition()
              .duration(300)
              .attr('r', pointRadius)
              .attr('opacity', pointOpacity)
          ),
      (update) =>
        update.call((update) =>
          update
            .transition()
            .duration(300)
            .attr('cx', (d) => xScale(d.x))
            .attr('cy', (d) => yScale(d.y))
        ),
      (exit) =>
        exit.call((exit) =>
          exit
            .transition()
            .duration(300)
            .attr('r', 0)
            .attr('opacity', 0)
            .remove()
        )
    )
}
