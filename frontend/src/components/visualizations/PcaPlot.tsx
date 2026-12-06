/**
 * PcaPlot Component
 *
 * Principal component analysis of the selected numeric columns:
 * - scree plot (variance explained per component)
 * - loadings table (how each column contributes to each component)
 * - scatter of the first two components
 *
 * Usage:
 *   <PcaPlot dimensions={['temperature', 'humidity', 'pressure']} />
 */

import { useEffect, useRef } from 'react'
import * as d3 from 'd3'
import { usePca } from '../../hooks/usePca'
import { cumulativeVariance } from '../../lib/pca'
import { useEmbeddingBrush } from '../../hooks/useEmbeddingBrush'
import { useEncodedPoints } from '../../hooks/useEncodedPoints'
import { attachEmbeddingBrush, highlightPoints } from '../../lib/embeddingBrush'
import { placeMarker } from '../../lib/glyph'
import { useTheme } from '../../hooks/useTheme'
import { plotSurfaceProps } from '../../lib/theme'
import { usePlotSize } from '../../hooks/usePlotSize'
import { pcaChartSize } from '../../lib/plotSize'

const COMPONENTS = 3
/** Width before the panel is measured, and in unit tests: the two charts side by side at 320 x 220 */
const FALLBACK_SIZE = { width: 672, height: 220 }
/** Space between the two charts */
const CHART_GAP = 32
const MARGIN = { top: 20, right: 20, bottom: 35, left: 45 }
const MIN_COLUMNS = 2

interface PcaPlotProps {
  dimensions: string[]
}

export function PcaPlot({ dimensions }: PcaPlotProps) {
  const theme = useTheme()
  // The two charts share the panel width, or stack when it is narrow
  const { roomRef, size: room } = usePlotSize(FALLBACK_SIZE)
  const { width: chartWidth, height: chartHeight } = pcaChartSize(room?.width ?? FALLBACK_SIZE.width, CHART_GAP)
  const screeRef = useRef<SVGSVGElement>(null)
  const scatterRef = useRef<SVGSVGElement>(null)
  const components = Math.min(COMPONENTS, dimensions.length)
  const { data, isPending, error } = usePca(dimensions, components)
  const { brushedPointIds, brushStyles, handleBrushEnd } = useEmbeddingBrush()
  const encoded = useEncodedPoints()

  useEffect(() => {
    if (!data || !screeRef.current) return

    const innerWidth = chartWidth - MARGIN.left - MARGIN.right
    const innerHeight = chartHeight - MARGIN.top - MARGIN.bottom
    const svg = d3.select(screeRef.current)
    svg.selectAll('*').remove()

    const group = svg.append('g').attr('transform', `translate(${MARGIN.left},${MARGIN.top})`)
    const labels = data.explained_variance_ratio.map((_, i) => `PC${i + 1}`)
    const x = d3.scaleBand().domain(labels).range([0, innerWidth]).padding(0.3)
    const y = d3.scaleLinear().domain([0, 1]).range([innerHeight, 0])

    group
      .selectAll('rect')
      .data(data.explained_variance_ratio)
      .join('rect')
      .attr('x', (_, i) => x(labels[i]) ?? 0)
      .attr('y', (value) => y(value))
      .attr('width', x.bandwidth())
      .attr('height', (value) => innerHeight - y(value))
      .attr('fill', theme.colours.categoryBar)

    group.append('g').attr('transform', `translate(0,${innerHeight})`).call(d3.axisBottom(x))
    group
      .append('g')
      .call(d3.axisLeft(y).ticks(5).tickFormat((d) => `${Math.round(Number(d) * 100)}%`))
  }, [data, theme, chartWidth, chartHeight])

  useEffect(() => {
    if (!data || !scatterRef.current || data.scores.length === 0) return

    const innerWidth = chartWidth - MARGIN.left - MARGIN.right
    const innerHeight = chartHeight - MARGIN.top - MARGIN.bottom
    const svg = d3.select(scatterRef.current)
    svg.selectAll('*').remove()

    const group = svg.append('g').attr('transform', `translate(${MARGIN.left},${MARGIN.top})`)
    const xExtent = d3.extent(data.scores, (point) => point[0]) as [number, number]
    const yExtent = d3.extent(data.scores, (point) => point[1]) as [number, number]
    const x = d3.scaleLinear().domain(xExtent).nice().range([0, innerWidth])
    const y = d3.scaleLinear().domain(yExtent).nice().range([innerHeight, 0])

    const markers = group
      .selectAll<SVGPathElement, number[]>('path')
      .data(data.scores)
      .join('path')
      .each(function (point) {
        placeMarker(this, x(point[0]), y(point[1]))
      })

    highlightPoints(markers, brushedPointIds, { ...encoded, brushStyles })

    group.append('g').attr('transform', `translate(0,${innerHeight})`).call(d3.axisBottom(x).ticks(5))
    group.append('g').call(d3.axisLeft(y).ticks(5))
    group
      .append('text')
      .attr('x', innerWidth / 2)
      .attr('y', innerHeight + 32)
      .attr('text-anchor', 'middle')
      .attr('font-size', theme.fonts.title)
      .text('PC1')
    group
      .append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -innerHeight / 2)
      .attr('y', -35)
      .attr('text-anchor', 'middle')
      .attr('font-size', theme.fonts.title)
      .text('PC2')

    attachEmbeddingBrush(group.node() as Element, markers, [innerWidth, innerHeight], handleBrushEnd)
  }, [data, brushedPointIds, brushStyles, handleBrushEnd, encoded, theme, chartWidth, chartHeight])

  if (dimensions.length < MIN_COLUMNS) {
    return <p className="text-gray-600">Select at least two numeric columns for PCA.</p>
  }

  if (isPending) {
    return <p className="text-gray-600">Running PCA...</p>
  }

  if (error || !data) {
    return (
      <p className="text-red-700">
        PCA failed: {error instanceof Error ? error.message : 'unknown error'}
      </p>
    )
  }

  const cumulative = cumulativeVariance(data.explained_variance_ratio)
  const twoComponentShare = cumulative[Math.min(1, cumulative.length - 1)]

  return (
    <div className="space-y-6">
      <p className="text-sm text-gray-700">
        The first two components explain {Math.round(twoComponentShare * 100)}% of the variance.
      </p>

      <div ref={roomRef} className="flex flex-wrap" style={{ gap: CHART_GAP }}>
        <div>
          <h3 className="text-sm font-medium text-gray-900 mb-1">Variance explained</h3>
          <svg ref={screeRef} width={chartWidth} height={chartHeight} {...plotSurfaceProps(theme)} />
        </div>
        <div>
          <h3 className="text-sm font-medium text-gray-900 mb-1">First two components</h3>
          <svg ref={scatterRef} width={chartWidth} height={chartHeight} {...plotSurfaceProps(theme)} />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-1">Loadings</h3>
        <div className="overflow-x-auto">
          <table className="text-sm">
            <thead>
              <tr>
                <th className="px-3 py-1 text-left text-gray-600">Component</th>
                {data.columns.map((column) => (
                  <th key={column} className="px-3 py-1 text-right text-gray-600">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.loadings.map((vector, i) => (
                <tr key={i} className="border-t border-gray-200">
                  <td className="px-3 py-1 font-medium">PC{i + 1}</td>
                  {vector.map((value, j) => (
                    <td key={j} className="px-3 py-1 text-right font-mono">
                      {value.toFixed(2)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
