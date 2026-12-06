/**
 * SPLOM (Scatterplot Matrix) Component
 *
 * Renders a scatterplot matrix showing all pairwise relationships
 * between selected dimensions.
 */

import { useEffect, useRef, useMemo, useState } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useFullRows } from '../../hooks/useFullRows'
import { useEncodedPoints } from '../../hooks/useEncodedPoints'
import { useEmbeddingBrush } from '../../hooks/useEmbeddingBrush'
import { useEncodingStore } from '../../stores/encodingStore'
import {
  renderSPLOM,
  type SPLOMDataPoint,
} from '../../lib/d3/splom'
import type { TooltipState } from '../../lib/d3/tooltip'
import { Tooltip } from './Tooltip'
import { useTheme } from '../../hooks/useTheme'
import { plotSurfaceProps } from '../../lib/theme'

interface SPLOMProps {
  dimensions: string[] // Which columns to display
  width?: number
  height?: number
}

export function SPLOM({
  dimensions,
  width = 1000,
  height = 1000,
}: SPLOMProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const theme = useTheme()
  const [tooltip, setTooltip] = useState<TooltipState>({
    visible: false,
    data: null,
    position: { x: 0, y: 0 },
  })

  // Get data from stores
  const { preview } = useDatasetStore()
  const fullRows = useFullRows()
  const encoded = useEncodedPoints()
  const { brushedPointIds, brushStyles, handleBrushEnd: handleBrush } = useEmbeddingBrush()
  const colorEncoding = useEncodingStore((state) => state.encodings.colorBy)
  const sizeEncoding = useEncodingStore((state) => state.encodings.sizeBy)

  // Transform preview data into SPLOM format
  const data: SPLOMDataPoint[] = useMemo(() => {
    if (!preview || dimensions.length === 0) return []

    const allRows = fullRows ?? [...preview.head, ...preview.tail]

    return allRows.map((row, index) => {
      const values: Record<string, number> = {}

      dimensions.forEach((dim) => {
        values[dim] = Number(row[dim]) || 0
      })

      const point: SPLOMDataPoint = {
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

    const cleanup = renderSPLOM(svgRef.current, data, {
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
  }, [data, dimensions, brushedPointIds, brushStyles, handleBrush, colorEncoding, sizeEncoding, theme])

  // Show message if no dimensions selected
  if (dimensions.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-500">
          Select at least two dimensions to display scatterplot matrix
        </p>
      </div>
    )
  }

  // Show message if only one dimension
  if (dimensions.length === 1) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-500">
          Select at least two dimensions for a scatterplot matrix
        </p>
      </div>
    )
  }

  // Show message if no data
  if (!preview) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-gray-500">Upload a dataset to see scatterplot matrix</p>
      </div>
    )
  }

  return (
    <div className="splom-container">
      <svg
        ref={svgRef}
        width={width}
        height={height}
        {...plotSurfaceProps(theme, { className: 'splom', framed: true })}
      />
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
