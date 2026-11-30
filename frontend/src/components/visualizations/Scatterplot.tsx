/**
 * Scatterplot Component
 *
 * React wrapper for D3 scatterplot visualization.
 * Owns the SVG element and delegates rendering to D3 via useD3Scatterplot hook.
 *
 * Now reads axis selections from visualizationStore instead of props,
 * allowing dynamic axis changes via ScatterplotControls.
 */

import { useRef, useMemo, useCallback, useState } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useVisualizationStore } from '../../stores/visualizationStore'
import { useEncodingStore } from '../../stores/encodingStore'
import { useActivityStore } from '../../stores/activityStore'
import { useD3Scatterplot } from '../../hooks/useD3Scatterplot'
import { useFullRows } from '../../hooks/useFullRows'
import { useEncodedPoints } from '../../hooks/useEncodedPoints'
import type { DataPoint, ScatterplotConfig } from '../../types/visualization'
import type { TooltipState } from '../../lib/d3/tooltip'
import { Tooltip } from './Tooltip'

interface ScatterplotProps {
  width?: number
  height?: number
}

export function Scatterplot({
  width = 800,
  height = 600,
}: ScatterplotProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const preview = useDatasetStore((state) => state.preview)
  const fullRows = useFullRows()
  const encoded = useEncodedPoints()
  const {
    xAxis,
    yAxis,
    brushedPointIds,
    setBrushedPoints,
  } = useVisualizationStore()
  const colorEncoding = useEncodingStore((state) => state.encodings.colorBy)
  const sizeEncoding = useEncodingStore((state) => state.encodings.sizeBy)
  const logEvent = useActivityStore((state) => state.logEvent)

  // Tooltip state
  const [tooltip, setTooltip] = useState<TooltipState>({
    visible: false,
    data: null,
    position: { x: 0, y: 0 },
  })

  // Handle brush selection changes
  const handleBrushEnd = useCallback(
    (selectedIndices: number[]) => {
      setBrushedPoints(selectedIndices)
      logEvent({
        type: 'brush_selection',
        payload: {
          pointIds: selectedIndices,
          count: selectedIndices.length,
        },
      })
    },
    [setBrushedPoints, logEvent]
  )

  // Transform preview data into DataPoint[] format
  const data: DataPoint[] = useMemo(() => {
    if (!preview || !xAxis || !yAxis) return []

    // Combine head and tail for visualization
    const allRows = fullRows ?? [...preview.head, ...preview.tail]

    return allRows.map((row, index) => {
      const point: DataPoint = {
        index,
        x: Number(row[xAxis]) || 0,
        y: Number(row[yAxis]) || 0,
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
  }, [preview, fullRows, xAxis, yAxis, colorEncoding, sizeEncoding, encoded])

  // Create scatterplot configuration
  const config: ScatterplotConfig = useMemo(
    () => ({
      width,
      height,
      margin: {
        top: 20,
        right: 20,
        bottom: 60,
        left: 60,
      },
      xAxis: {
        column: xAxis,
        label: xAxis || '',
        scale: 'linear',
      },
      yAxis: {
        column: yAxis,
        label: yAxis || '',
        scale: 'linear',
      },
      colorEncoding: colorEncoding
        ? {
            column: colorEncoding,
            type: 'categorical', // For now, assume categorical for string columns
            scale: undefined, // D3 will auto-generate colors
          }
        : undefined,
      sizeEncoding: sizeEncoding
        ? {
            column: sizeEncoding,
            range: [4, 12], // Min to max point radius
          }
        : undefined,
      pointRadius: 4,
      pointOpacity: 0.7,
      brushedPointIds,
      onBrushEnd: handleBrushEnd,
      onTooltipChange: setTooltip,
    }),
    [width, height, xAxis, yAxis, colorEncoding, sizeEncoding, brushedPointIds, handleBrushEnd]
  )

  // Use the D3 hook to render
  useD3Scatterplot(svgRef, { data, config })

  // Show message if no axes selected
  if (!xAxis || !yAxis) {
    return (
      <div className="scatterplot-container p-8 text-center bg-gray-50 border border-gray-200 rounded-lg">
        <p className="text-gray-600">
          Please select X and Y axes from the controls above to view the scatterplot.
        </p>
      </div>
    )
  }

  return (
    <div className="scatterplot-container">
      <svg
        ref={svgRef}
        width={width}
        height={height}
        className="scatterplot"
        style={{ border: '1px solid #e5e7eb' }}
      />
      {tooltip.visible && tooltip.data && (
        <Tooltip
          data={tooltip.data}
          position={tooltip.position}
          index={tooltip.index}
        />
      )}
      <div className="mt-2 text-sm text-gray-600">
        <p>
          Showing {data.length} points ({fullRows ? 'all rows' : 'preview: first 10 + last 10 rows'})
        </p>
        <p>
          X: {xAxis} | Y: {yAxis}
        </p>
      </div>
    </div>
  )
}
