/**
 * Scatterplot Component
 *
 * React wrapper for D3 scatterplot visualization.
 * Owns the SVG element and delegates rendering to D3 via useD3Scatterplot hook.
 *
 * Now reads axis selections from visualizationStore instead of props,
 * allowing dynamic axis changes via ScatterplotControls.
 */

import { useRef, useMemo, useState } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useEncodingStore } from '../../stores/encodingStore'
import { useVisualizationStore } from '../../stores/visualizationStore'
import { useLabelStore } from '../../stores/labelStore'
import { useEmbeddingBrush } from '../../hooks/useEmbeddingBrush'
import { useD3Scatterplot } from '../../hooks/useD3Scatterplot'
import { useFullRows } from '../../hooks/useFullRows'
import { axisCategories, axisValue } from '../../lib/categorical'
import { useEncodedPoints } from '../../hooks/useEncodedPoints'
import type { DataPoint, ScatterplotConfig } from '../../types/visualization'
import type { TooltipState } from '../../lib/d3/tooltip'
import { Tooltip } from './Tooltip'
import { useTheme } from '../../hooks/useTheme'
import { plotSurfaceProps } from '../../lib/theme'
import { usePlotSize } from '../../hooks/usePlotSize'
import type { PlotSize } from '../../lib/plotSize'

/** Size before the panel is measured, and in unit tests */
const FALLBACK_SIZE = { width: 800, height: 600 }

interface ScatterplotProps {
  xAxis: string | null
  yAxis: string | null
  /** Draw at this size instead of filling the panel (the correlation matrix pair view) */
  fixedSize?: PlotSize
}

export function Scatterplot({
  xAxis,
  yAxis,
  fixedSize,
}: ScatterplotProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const { roomRef, roomProps, size: roomSize } = usePlotSize(FALLBACK_SIZE)
  const size = fixedSize ?? roomSize
  const width = size?.width ?? FALLBACK_SIZE.width
  const height = size?.height ?? FALLBACK_SIZE.height
  const theme = useTheme()
  const preview = useDatasetStore((state) => state.preview)
  const metadata = useDatasetStore((state) => state.metadata)
  const fullRows = useFullRows()
  const encoded = useEncodedPoints()
  const colorEncoding = useEncodingStore((state) => state.encodings.colorBy)
  const sizeEncoding = useEncodingStore((state) => state.encodings.sizeBy)
  const { brushedPointIds, brushStyles, handleBrushEnd, handleRemove } = useEmbeddingBrush()
  const brushShape = useVisualizationStore((state) => state.brushShape)
  const brushCombine = useVisualizationStore((state) => state.brushCombine)
  const labels = useLabelStore((state) => state.labels)
  const inspectRow = useLabelStore((state) => state.inspectRow)

  // Tooltip state
  const [tooltip, setTooltip] = useState<TooltipState>({
    visible: false,
    data: null,
    position: { x: 0, y: 0 },
  })

  // All rows once loaded, the preview until then; a text axis gets its categories from these rows
  const allRows = useMemo(
    () => fullRows ?? (preview ? [...preview.head, ...preview.tail] : []),
    [fullRows, preview]
  )
  const xCategories = useMemo(
    () => axisCategories(xAxis, metadata?.dtypes ?? {}, allRows),
    [xAxis, metadata, allRows]
  )
  const yCategories = useMemo(
    () => axisCategories(yAxis, metadata?.dtypes ?? {}, allRows),
    [yAxis, metadata, allRows]
  )

  // Transform preview data into DataPoint[] format
  const data: DataPoint[] = useMemo(() => {
    if (!preview || !xAxis || !yAxis) return []

    // Rows with no value on a text axis are left out of the plot
    return allRows.flatMap((row, index) => {
      const x = axisValue(row[xAxis], xCategories, index)
      const y = axisValue(row[yAxis], yCategories, index)
      if (x === null || y === null) return []
      const point: DataPoint = { index, x, y }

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

      return [point]
    })
  }, [preview, allRows, xAxis, yAxis, xCategories, yCategories, colorEncoding, sizeEncoding, encoded])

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
        categories: xCategories,
      },
      yAxis: {
        column: yAxis,
        label: yAxis || '',
        scale: 'linear',
        categories: yCategories,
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
      brushStyles,
      onBrushEnd: handleBrushEnd,
      brushShape,
      brushCombine,
      onRemove: handleRemove,
      onTooltipChange: setTooltip,
      labels,
      onPointInspect: inspectRow,
      theme,
    }),
    [width, height, xAxis, yAxis, colorEncoding, sizeEncoding, brushedPointIds, brushStyles, handleBrushEnd, brushShape, brushCombine, handleRemove, labels, inspectRow, xCategories, yCategories, theme]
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

  const plot = (
    <svg
      ref={svgRef}
      width={width}
      height={height}
      {...plotSurfaceProps(theme, { className: 'scatterplot', framed: true })}
    />
  )

  return (
    <div className="scatterplot-container flex-1 min-h-0 flex flex-col">
      {fixedSize ? plot : <div ref={roomRef} {...roomProps}>{size && plot}</div>}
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
          X: {xAxis} | Y: {yAxis} | Shift-click a point to inspect it
        </p>
      </div>
    </div>
  )
}
