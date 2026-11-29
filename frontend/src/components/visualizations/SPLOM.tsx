/**
 * SPLOM (Scatterplot Matrix) Component
 *
 * Renders a scatterplot matrix showing all pairwise relationships
 * between selected dimensions.
 */

import { useEffect, useRef, useMemo } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useVisualizationStore } from '../../stores/visualizationStore'
import {
  renderSPLOM,
  type SPLOMDataPoint,
} from '../../lib/d3/splom'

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

  // Get data from stores
  const { preview } = useDatasetStore()
  const {
    brushedPointIds,
    setBrushedPoints,
    colorEncoding,
    sizeEncoding,
  } = useVisualizationStore()

  // Transform preview data into SPLOM format
  const data: SPLOMDataPoint[] = useMemo(() => {
    if (!preview || dimensions.length === 0) return []

    const allRows = [...preview.head, ...preview.tail]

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

      return point
    })
  }, [preview, dimensions, colorEncoding, sizeEncoding])

  // Handle brush callback
  const handleBrush = (indices: number[]) => {
    setBrushedPoints(indices)
  }

  // Render D3 visualization
  useEffect(() => {
    if (!svgRef.current || data.length === 0) return

    const cleanup = renderSPLOM(svgRef.current, data, {
      dimensions,
      brushedIndices: brushedPointIds,
      colorColumn: colorEncoding ?? undefined,
      sizeColumn: sizeEncoding ?? undefined,
      onBrush: handleBrush,
    })

    return cleanup
  }, [data, dimensions, brushedPointIds, colorEncoding, sizeEncoding])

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
        className="splom"
        style={{ border: '1px solid #e5e7eb' }}
      />
    </div>
  )
}
