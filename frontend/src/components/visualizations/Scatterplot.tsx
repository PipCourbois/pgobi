/**
 * Scatterplot Component
 *
 * React wrapper for D3 scatterplot visualization.
 * Owns the SVG element and delegates rendering to D3 via useD3Scatterplot hook.
 */

import { useRef, useMemo } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useD3Scatterplot } from '../../hooks/useD3Scatterplot'
import type { DataPoint, ScatterplotConfig } from '../../types/visualization'

interface ScatterplotProps {
  xColumn: string
  yColumn: string
  width?: number
  height?: number
}

export function Scatterplot({
  xColumn,
  yColumn,
  width = 800,
  height = 600,
}: ScatterplotProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const preview = useDatasetStore((state) => state.preview)

  // Transform preview data into DataPoint[] format
  const data: DataPoint[] = useMemo(() => {
    if (!preview) return []

    // Combine head and tail for visualization
    const allRows = [...preview.head, ...preview.tail]

    return allRows.map((row, index) => ({
      index,
      x: Number(row[xColumn]) || 0,
      y: Number(row[yColumn]) || 0,
    }))
  }, [preview, xColumn, yColumn])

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
        column: xColumn,
        label: xColumn,
        scale: 'linear',
      },
      yAxis: {
        column: yColumn,
        label: yColumn,
        scale: 'linear',
      },
      pointRadius: 4,
      pointOpacity: 0.7,
    }),
    [width, height, xColumn, yColumn]
  )

  // Use the D3 hook to render
  useD3Scatterplot(svgRef, { data, config })

  return (
    <div className="scatterplot-container">
      <svg
        ref={svgRef}
        width={width}
        height={height}
        className="scatterplot"
        style={{ border: '1px solid #e5e7eb' }}
      />
      <div className="mt-2 text-sm text-gray-600">
        <p>
          Showing {data.length} points (preview data: first 10 + last 10 rows)
        </p>
        <p>
          X: {xColumn} | Y: {yColumn}
        </p>
      </div>
    </div>
  )
}
