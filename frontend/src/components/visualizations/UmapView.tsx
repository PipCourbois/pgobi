/**
 * UmapView Component
 *
 * UMAP embedding of the selected numeric columns as a 2-D scatterplot.
 * Like t-SNE it keeps neighbourhoods together, but it also tends to keep
 * the broader layout between clusters, and it is faster on large datasets.
 *
 * Usage:
 *   <UmapView dimensions={['temperature', 'humidity', 'pressure']} />
 */

import { useEffect, useRef, useState } from 'react'
import { useUmap } from '../../hooks/useUmap'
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
const DEFAULT_NEIGHBORS = 15
const NEIGHBOR_PRESETS = [5, 10, 15, 30, 50]
const MIN_NEIGHBORS = 2
const MAX_NEIGHBORS = 100
const DEFAULT_MIN_DIST = 0.1
const MIN_DIST_PRESETS = [0, 0.1, 0.25, 0.5, 1]
const MIN_COLUMNS = 2

interface UmapViewProps {
  dimensions: string[]
}

export function UmapView({ dimensions }: UmapViewProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const { roomRef, roomProps, size } = usePlotSize(FALLBACK_SIZE, { square: true })
  const side = size?.width ?? FALLBACK_SIZE.width
  const theme = useTheme()
  const [requestedNeighbors, setRequestedNeighbors] = useState(DEFAULT_NEIGHBORS)
  const [minDist, setMinDist] = useState(DEFAULT_MIN_DIST)
  const rowCount = useDatasetStore((state) => state.metadata?.row_count ?? 0)

  // UMAP needs n_neighbors below the row count, so small datasets get a smaller cap
  const neighborsCap = Math.max(MIN_NEIGHBORS, Math.min(MAX_NEIGHBORS, rowCount - 1))
  const neighbourOptions = presetsUpTo(NEIGHBOR_PRESETS, neighborsCap)
  const nNeighbors = clampToPresets(requestedNeighbors, neighbourOptions)
  const { data, isPending, error } = useUmap(dimensions, nNeighbors, minDist)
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
    return <p className="text-gray-600">Select at least two numeric columns for UMAP.</p>
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-6 text-sm">
        <label className="flex items-center gap-2">
          Neighbours
          <select
            value={nNeighbors}
            onChange={(event) => setRequestedNeighbors(Number(event.target.value))}
            className="border border-gray-300 rounded px-2 py-1"
          >
            {neighbourOptions.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          Min distance
          <select
            value={minDist}
            onChange={(event) => setMinDist(Number(event.target.value))}
            className="border border-gray-300 rounded px-2 py-1"
          >
            {MIN_DIST_PRESETS.map((value) => (
              <option key={value} value={value}>
                {value.toFixed(2)}
              </option>
            ))}
          </select>
        </label>
        <span className="text-gray-500">Changes run once, when you pick a value.</span>
      </div>

      {isPending && <p className="text-gray-600">Running UMAP...</p>}

      {error && (
        <p className="text-red-700">
          UMAP failed: {error instanceof Error ? error.message : 'unknown error'}
        </p>
      )}

      <div ref={roomRef} {...roomProps}>
        {size && (
          <svg
            ref={svgRef}
            width={side}
            height={side}
            {...plotSurfaceProps(theme, { className: 'umap', framed: true })}
          />
        )}
      </div>
    </div>
  )
}
