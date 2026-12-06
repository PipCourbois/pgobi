/**
 * D3.js Scatterplot Rendering
 *
 * Pure D3 rendering functions for scatterplot visualization.
 * React controls lifecycle, D3 handles rendering.
 */

import * as d3 from 'd3'
import type { Axis, ScatterplotConfig, DataPoint } from '../../types/visualization'
import { setupBrush } from './brushing'
import { setupShapeBrush } from './shapeBrushing'
import { attachNearestPointTooltip, attachNearestPositionTooltip, createTooltipUpdater } from './tooltip'
import { markerPath, placeMarker } from '../glyph'
import { DEFAULT_BRUSH_STYLE } from '../brushes'
import { DEFAULT_THEME, categoricalScale } from '../theme'
import { nearestPositionIndex, type Point } from '../brushModes'
import { packPoints, resolveVisual, usesWebgl, type VisualContext } from '../webgl/pointBuffers'
import { drawWebglPoints } from './webglScatterplot'

/** How close, in pixels, a Shift-click must be to a point to inspect it */
const INSPECT_RADIUS = 8

/** A linear scale for one axis. A text axis spans its categories, one position each. */
function axisScale(
  axis: Axis,
  extent: [number, number],
  range: [number, number]
): d3.ScaleLinear<number, number> {
  if (axis.categories) {
    return d3.scaleLinear().domain([-0.5, axis.categories.length - 0.5]).range(range)
  }
  return d3.scaleLinear().domain(axis.domain || extent).range(range).nice()
}

/** An axis generator; a text axis labels each category at its position */
function makeAxis(
  scale: d3.ScaleLinear<number, number>,
  axis: Axis,
  side: 'bottom' | 'left'
): d3.Axis<d3.NumberValue> {
  const generator = side === 'bottom' ? d3.axisBottom(scale) : d3.axisLeft(scale)
  if (!axis.categories) return generator
  const categories = axis.categories
  return generator
    .tickValues(d3.range(categories.length))
    .tickFormat((value) => categories[Number(value)] ?? '')
}

/** A value as the tooltip shows it: the category name for a text axis */
function displayValue(value: number, axis: Axis): string | number {
  return axis.categories ? (axis.categories[Math.round(value)] ?? value) : value
}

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
    labels = {},
    onPointInspect,
    theme = DEFAULT_THEME,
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
  const xScale = axisScale(xAxis, d3.extent(data, (d) => d.x) as [number, number], [0, innerWidth])
  const yScale = axisScale(yAxis, d3.extent(data, (d) => d.y) as [number, number], [innerHeight, 0])

  // Create set of brushed indices for fast lookup
  const brushedSet = new Set(brushedPointIds || [])

  // Create color scale for categorical encoding
  let colorScale: d3.ScaleOrdinal<string, string> | undefined
  if (config.colorEncoding && config.colorEncoding.column) {
    const colorValues = Array.from(new Set(data.map((d) => String(d.color))))
    colorScale = categoricalScale(theme, colorValues)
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
    .call(makeAxis(xScale, xAxis, 'bottom'))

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
    .call(makeAxis(yScale, yAxis, 'left'))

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
      makeAxis(yScale, yAxis, 'left')
        .tickSize(-innerWidth)
        .tickFormat(() => '')
    )

  g.append('g')
    .attr('class', 'grid')
    .attr('opacity', 0.1)
    .attr('transform', `translate(0,${innerHeight})`)
    .call(
      makeAxis(xScale, xAxis, 'bottom')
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
    colorScale && d.color !== undefined ? colorScale(String(d.color)) : theme.colours.point
  const isFilled = (d: DataPoint) => brushStyleOf(d)?.filled ?? d.filled !== false

  // Above the WebGL threshold the points go on a canvas; if WebGL is unavailable they stay SVG
  const visualContext: VisualContext = {
    brushedIds: brushedSet,
    brushStyles: config.brushStyles,
    pointOpacity,
    colourOf: colorOf,
    radiusOf,
  }
  const placed = usesWebgl(data.length)
    ? data.map((d) => ({ datum: d, x: xScale(d.x), y: yScale(d.y), visual: resolveVisual(d, visualContext) }))
    : []
  const webglLayer = usesWebgl(data.length)
    ? drawWebglPoints(g, { width: innerWidth, height: innerHeight }, packPoints(placed))
    : null

  const points = webglLayer ? null : g.selectAll<SVGPathElement, DataPoint>('.point')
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
      return isFilled(d) ? theme.colours.pointOutline : colorOf(d)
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
      theme,
    })
  } else if (onSelection) {
    const positions = data.map((d) => [xScale(d.x), yScale(d.y)] as [number, number])
    brushCleanup = setupShapeBrush(g as unknown as d3.Selection<SVGGElement, unknown, null, undefined>, {
      shape: brushShape === 'rectangle' ? 'polygon' : brushShape,
      width: innerWidth,
      height: innerHeight,
      positions,
      onShape: onSelection,
      theme,
    })
  }

  // Setup tooltip after the brush: its overlay covers the points, so hover is hit-tested from it
  let tooltipCleanup: (() => void) | undefined
  if (onTooltipChange) {
    const hoverTarget: d3.Selection<any, any, any, any> = onSelection
      ? d3.select(svg).select(brushShape === 'rectangle' ? '.brush .overlay' : '.shape-capture')
      : d3.select(svg)
    const tooltipConfig = {
        getData: (d: DataPoint) => {
          // Return all properties except internal ones
          const { index, x, y, color, size, glyph, filled, ...rest } = d
          const label = labels[String(index)]
          return {
            ...(label ? { Label: label } : {}),
            [xAxis.label]: displayValue(x, xAxis),
            [yAxis.label]: displayValue(y, yAxis),
            ...(color !== undefined && config.colorEncoding ? { [config.colorEncoding.column || 'Color']: color } : {}),
            ...(size !== undefined && config.sizeEncoding ? { [config.sizeEncoding.column || 'Size']: size } : {}),
            ...rest
          }
        },
        getIndex: (d: DataPoint) => d.index,
    }
    const updateTooltip = createTooltipUpdater(onTooltipChange)
    tooltipCleanup = points
      ? attachNearestPointTooltip(hoverTarget, points, g.node() as Element, tooltipConfig, updateTooltip)
      : attachNearestPositionTooltip(hoverTarget, placed, g.node() as Element, tooltipConfig, updateTooltip)
  }

  // Shift-click on a point opens its inspector, in every selection shape
  let inspectCleanup: (() => void) | undefined
  if (onPointInspect) {
    const positions = data.map((d) => [xScale(d.x), yScale(d.y)] as Point)
    const handleInspectClick = (event: MouseEvent) => {
      if (!event.shiftKey) return
      const nearest = nearestPositionIndex(positions, d3.pointer(event, g.node()) as Point, INSPECT_RADIUS)
      if (nearest !== null) onPointInspect(data[nearest].index)
    }
    svg.addEventListener('click', handleInspectClick)
    inspectCleanup = () => svg.removeEventListener('click', handleInspectClick)
  }

  // Cleanup function
  return () => {
    if (webglLayer) {
      webglLayer.cleanup()
    }
    if (inspectCleanup) {
      inspectCleanup()
    }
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
          .attr('fill', (config.theme ?? DEFAULT_THEME).colours.point)
          .attr('stroke', (config.theme ?? DEFAULT_THEME).colours.pointOutline)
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
