/**
 * ScatterplotControls Component
 *
 * Control panel for scatterplot configuration:
 * - X/Y axis selection
 * - Future: Color/size encoding selection
 * - Future: Brush controls (clear selection)
 */

import { useMemo } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useVisualizationStore } from '../../stores/visualizationStore'
import { useActivityStore } from '../../stores/activityStore'
import { Select } from '../common/Select'

export function ScatterplotControls() {
  const metadata = useDatasetStore((state) => state.metadata)
  const { xAxis, yAxis, setXAxis, setYAxis, brushedPointIds, clearBrush } =
    useVisualizationStore()
  const logEvent = useActivityStore((state) => state.logEvent)

  // Get numeric columns for axis selection
  const numericColumns = useMemo(() => {
    if (!metadata) return []

    return Object.entries(metadata.dtypes)
      .filter(([_, dtype]) => ['float64', 'int64'].includes(dtype))
      .map(([col, _]) => ({
        value: col,
        label: col,
      }))
  }, [metadata])

  // Handle X axis change
  const handleXAxisChange = (column: string) => {
    setXAxis(column)
    logEvent({
      type: 'axis_change',
      payload: { axis: 'x', column },
    })
  }

  // Handle Y axis change
  const handleYAxisChange = (column: string) => {
    setYAxis(column)
    logEvent({
      type: 'axis_change',
      payload: { axis: 'y', column },
    })
  }

  // Handle clear brush
  const handleClearBrush = () => {
    clearBrush()
    logEvent({
      type: 'brush_clear',
      payload: {},
    })
  }

  if (!metadata || numericColumns.length < 2) {
    return null
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        Scatterplot Controls
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* X Axis Selector */}
        <Select
          value={xAxis}
          options={numericColumns}
          onChange={handleXAxisChange}
          label="X Axis"
          placeholder="Select X axis..."
        />

        {/* Y Axis Selector */}
        <Select
          value={yAxis}
          options={numericColumns}
          onChange={handleYAxisChange}
          label="Y Axis"
          placeholder="Select Y axis..."
        />
      </div>

      {/* Brush Info and Clear Button */}
      {brushedPointIds.length > 0 && (
        <div className="mt-4 flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-md">
          <span className="text-sm text-blue-800">
            {brushedPointIds.length} point(s) selected
          </span>
          <button
            onClick={handleClearBrush}
            className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            Clear Selection
          </button>
        </div>
      )}
    </div>
  )
}
