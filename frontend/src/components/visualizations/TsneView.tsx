/**
 * TsneView Component
 *
 * t-SNE embedding of the selected numeric columns as a 2-D scatterplot.
 * Local neighbourhoods stay together; distances between far-apart clusters
 * are not meaningful.
 *
 * Usage:
 *   <TsneView dimensions={['temperature', 'humidity', 'pressure']} />
 */

import { useEffect, useRef, useState } from 'react'
import * as d3 from 'd3'
import { useTsne } from '../../hooks/useTsne'
import { useDatasetStore } from '../../stores/datasetStore'

const CHART_SIZE = 480
const MARGIN = 20
const DEFAULT_PERPLEXITY = 30
const MIN_PERPLEXITY = 2
const MAX_PERPLEXITY = 100
const MIN_COLUMNS = 2

interface TsneViewProps {
  dimensions: string[]
}

export function TsneView({ dimensions }: TsneViewProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [requestedPerplexity, setRequestedPerplexity] = useState(DEFAULT_PERPLEXITY)
  const rowCount = useDatasetStore((state) => state.metadata?.row_count ?? 0)

  // t-SNE needs perplexity below the row count, so small datasets get a smaller cap
  const perplexityCap = Math.max(MIN_PERPLEXITY, Math.min(MAX_PERPLEXITY, rowCount - 1))
  const perplexity = Math.min(requestedPerplexity, perplexityCap)
  const { data, isPending, error } = useTsne(dimensions, perplexity)

  useEffect(() => {
    if (!data || !svgRef.current || data.embedding.length === 0) return

    const innerSize = CHART_SIZE - 2 * MARGIN
    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    const xExtent = d3.extent(data.embedding, (point) => point[0]) as [number, number]
    const yExtent = d3.extent(data.embedding, (point) => point[1]) as [number, number]
    const x = d3.scaleLinear().domain(xExtent).nice().range([MARGIN, MARGIN + innerSize])
    const y = d3.scaleLinear().domain(yExtent).nice().range([MARGIN + innerSize, MARGIN])

    svg
      .selectAll('circle')
      .data(data.embedding)
      .join('circle')
      .attr('cx', (point) => x(point[0]))
      .attr('cy', (point) => y(point[1]))
      .attr('r', 3)
      .attr('fill', '#3b82f6')
      .attr('opacity', 0.6)
  }, [data])

  if (dimensions.length < MIN_COLUMNS) {
    return <p className="text-gray-600">Select at least two numeric columns for t-SNE.</p>
  }

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-3 text-sm">
        Perplexity
        <input
          type="range"
          min={MIN_PERPLEXITY}
          max={perplexityCap}
          step={1}
          value={perplexity}
          onChange={(event) => setRequestedPerplexity(Number(event.target.value))}
        />
        <span className="font-mono w-8">{perplexity}</span>
      </label>

      {isPending && <p className="text-gray-600">Running t-SNE...</p>}

      {error && (
        <p className="text-red-700">
          t-SNE failed: {error instanceof Error ? error.message : 'unknown error'}
        </p>
      )}

      {data && (
        <p className="text-sm text-gray-700">
          Final cost (KL divergence): {data.kl_divergence.toFixed(3)} · lower is better
        </p>
      )}

      <svg
        ref={svgRef}
        width={CHART_SIZE}
        height={CHART_SIZE}
        className="tsne"
        style={{ border: '1px solid #e5e7eb' }}
      />
    </div>
  )
}
