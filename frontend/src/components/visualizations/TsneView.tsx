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
import { useTsne } from '../../hooks/useTsne'
import { useDatasetStore } from '../../stores/datasetStore'
import { useEmbeddingBrush } from '../../hooks/useEmbeddingBrush'
import { useEncodedPoints } from '../../hooks/useEncodedPoints'
import { drawEmbedding } from '../../lib/embedding'
import { clampToPresets, presetsUpTo } from '../../lib/presets'
import { useTheme } from '../../hooks/useTheme'
import { plotSurfaceProps } from '../../lib/theme'
import { usePlotSize } from '../../hooks/usePlotSize'

/** Size before the panel is measured, and in unit tests */
const FALLBACK_SIZE = { width: 480, height: 480 }
const DEFAULT_PERPLEXITY = 30
const PERPLEXITY_PRESETS = [5, 10, 20, 30, 50]
const MIN_PERPLEXITY = 2
const MAX_PERPLEXITY = 100
const MIN_COLUMNS = 2

interface TsneViewProps {
  dimensions: string[]
}

export function TsneView({ dimensions }: TsneViewProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const { roomRef, roomProps, size } = usePlotSize(FALLBACK_SIZE, { square: true })
  const side = size?.width ?? FALLBACK_SIZE.width
  const theme = useTheme()
  const [requestedPerplexity, setRequestedPerplexity] = useState(DEFAULT_PERPLEXITY)
  const rowCount = useDatasetStore((state) => state.metadata?.row_count ?? 0)

  // t-SNE needs perplexity below the row count, so small datasets get a smaller cap
  const perplexityCap = Math.max(MIN_PERPLEXITY, Math.min(MAX_PERPLEXITY, rowCount - 1))
  const perplexityOptions = presetsUpTo(PERPLEXITY_PRESETS, perplexityCap)
  const perplexity = clampToPresets(requestedPerplexity, perplexityOptions)
  const { data, isPending, error } = useTsne(dimensions, perplexity)
  const { brushedPointIds, brushStyles, handleBrushEnd } = useEmbeddingBrush()
  const encoded = useEncodedPoints()

  useEffect(() => {
    if (!data || !svgRef.current) return
    drawEmbedding(svgRef.current, data.embedding, side, {
      brushedIds: brushedPointIds,
      onBrushEnd: handleBrushEnd,
      colors: encoded.colors,
      radii: encoded.radii,
      glyphs: encoded.glyphs,
      filled: encoded.filled,
      brushStyles,
    })
  }, [data, brushedPointIds, brushStyles, handleBrushEnd, encoded, side])

  if (dimensions.length < MIN_COLUMNS) {
    return <p className="text-gray-600">Select at least two numeric columns for t-SNE.</p>
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <label className="flex items-center gap-2 text-sm">
        Perplexity
        <select
          value={perplexity}
          onChange={(event) => setRequestedPerplexity(Number(event.target.value))}
          className="border border-gray-300 rounded px-2 py-1"
        >
          {perplexityOptions.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <span className="text-gray-500">Changes run once, when you pick a value.</span>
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

      <div ref={roomRef} {...roomProps}>
        {size && (
          <svg
            ref={svgRef}
            width={side}
            height={side}
            {...plotSurfaceProps(theme, { className: 'tsne', framed: true })}
          />
        )}
      </div>
    </div>
  )
}
