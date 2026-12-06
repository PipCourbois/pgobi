/**
 * ParallelCoordinates Component
 *
 * Renders a parallel coordinates plot showing multi-dimensional data
 * where each vertical axis represents a column/dimension.
 */

import { useEffect, useRef, useMemo, useState } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useFullRows } from '../../hooks/useFullRows'
import { useEncodedPoints } from '../../hooks/useEncodedPoints'
import { useEmbeddingBrush } from '../../hooks/useEmbeddingBrush'
import { useEncodingStore } from '../../stores/encodingStore'
import {
  renderParallelCoordinates,
  type ParallelCoordinatesDataPoint,
} from '../../lib/d3/parallelCoordinates'
import type { TooltipState } from '../../lib/d3/tooltip'
import { Tooltip } from './Tooltip'
import { useTheme } from '../../hooks/useTheme'
import { plotSurfaceProps } from '../../lib/theme'
import { usePlotSize } from '../../hooks/usePlotSize'

/** Size before the panel is measured, and in unit tests */
const FALLBACK_SIZE = { width: 1000, height: 500 }

interface ParallelCoordinatesProps {
  dimensions: string[] // Which columns to display as axes
}

export function ParallelCoordinates({
  dimensions,
}: ParallelCoordinatesProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const { roomRef, roomProps, size } = usePlotSize(FALLBACK_SIZE)
  const width = size?.width ?? FALLBACK_SIZE.width
  const height = size?.height ?? FALLBACK_SIZE.height
  const theme = useTheme()

  // Get data from stores
  const { preview } = useDatasetStore()
  const fullRows = useFullRows()
  const encoded = useEncodedPoints()
  const { brushedPointIds, brushStyles, handleBrushEnd: handleBrush } = useEmbeddingBrush()
  const colorEncoding = useEncodingStore((state) => state.encodings.colorBy)
  const sizeEncoding = useEncodingStore((state) => state.encodings.sizeBy)

  // Tooltip state
  const [tooltip, setTooltip] = useState<TooltipState>({
    visible: false,
    data: null,
    position: { x: 0, y: 0 },
  })

  // Transform preview data into parallel coordinates format
  const data: ParallelCoordinatesDataPoint[] = useMemo(() => {
    if (!preview || dimensions.length === 0) return []

    const allRows = fullRows ?? [...preview.head, ...preview.tail]

    return allRows.map((row, index) => {
      const values: Record<string, number> = {}

      dimensions.forEach((dim) => {
        values[dim] = Number(row[dim]) || 0
      })

      const point: ParallelCoordinatesDataPoint = {
        index,
        values,
      }

      // Add color value if color encoding is set
      if (colorEncoding && row[colorEncoding] != null) {
        const value = row[colorEncoding]
        if (typeof value === 'string' || typeof value === 'number') {
          point.color = value
        }
      }

      // Add size value if size encoding is set
      if (sizeEncoding) {
        point.size = Number(row[sizeEncoding]) || 0
      }

      // Shape and fill come from the shared encodings
      point.glyph = encoded.glyphs?.[index]
      point.filled = encoded.filled?.[index]

      return point
    })
  }, [preview, fullRows, dimensions, colorEncoding, sizeEncoding, encoded])

  // Render D3 visualization
  useEffect(() => {
    if (!svgRef.current || data.length === 0) return

    const cleanup = renderParallelCoordinates(svgRef.current, data, {
      theme,
      dimensions,
      brushedIndices: brushedPointIds,
      brushStyles,
      colorColumn: colorEncoding ?? undefined,
      sizeColumn: sizeEncoding ?? undefined,
      onBrush: handleBrush,
      onTooltipChange: setTooltip,
    })

    return cleanup
  }, [data, dimensions, brushedPointIds, brushStyles, handleBrush, colorEncoding, sizeEncoding, theme, width, height])

  // Show message if no dimensions selected
  if (dimensions.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-500">
          Select at least one dimension to display parallel coordinates
        </p>
      </div>
    )
  }

  // Show message if no data
  if (!preview) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-500">Upload a dataset to see parallel coordinates</p>
      </div>
    )
  }

  return (
    <div className="parallel-coordinates-container flex-1 min-h-0 flex flex-col">
      <div ref={roomRef} {...roomProps}>
        {size && (
          <svg
            ref={svgRef}
            width={width}
            height={height}
            {...plotSurfaceProps(theme, { className: 'parallel-coordinates', framed: true })}
          />
        )}
      </div>
      {tooltip.visible && tooltip.data && (
        <Tooltip
          data={tooltip.data}
          position={tooltip.position}
          index={tooltip.index}
        />
      )}
    </div>
  )
}
