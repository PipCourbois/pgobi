/**
 * ScatterplotControls Component
 *
 * Control panel for the scatterplot panel: X and Y axis selection, and the
 * count of brushed rows with a reset. The colour, size, shape and fill settings
 * are shared by every plot, so they live in the workspace encoding bar.
 */

import { useMemo } from 'react'
import { useNumericColumns } from '../../hooks/useNumericColumns'
import { useCategoricalColumns } from '../../hooks/useCategoricalColumns'
import { useDatasetStore } from '../../stores/datasetStore'
import { useActivityStore } from '../../stores/activityStore'
import { useBrushStore } from '../../stores/brushStore'
import { brushedRows } from '../../lib/brushes'
import { Select } from '../common/Select'

interface ScatterplotControlsProps {
  xAxis: string | null
  yAxis: string | null
  onXAxisChange: (column: string) => void
  onYAxisChange: (column: string) => void
}

export function ScatterplotControls({
  xAxis,
  yAxis,
  onXAxisChange,
  onYAxisChange,
}: ScatterplotControlsProps) {
  const metadata = useDatasetStore((state) => state.metadata)
  const brushes = useBrushStore((state) => state.brushes)
  const resetBrushes = useBrushStore((state) => state.resetBrushes)
  const logEvent = useActivityStore((state) => state.logEvent)

  // Axis choices: numeric columns (including transformed ones), then text columns as categorical axes
  const columnNames = useNumericColumns()
  const categoricalColumns = useCategoricalColumns()
  const axisOptions = useMemo(
    () => [...columnNames, ...categoricalColumns].map((col) => ({ value: col, label: col })),
    [columnNames, categoricalColumns]
  )

  // Handle X axis change
  const handleXAxisChange = (column: string) => {
    onXAxisChange(column)
    logEvent({
      type: 'axis_change',
      payload: { axis: 'x', column },
    })
  }

  // Handle Y axis change
  const handleYAxisChange = (column: string) => {
    onYAxisChange(column)
    logEvent({
      type: 'axis_change',
      payload: { axis: 'y', column },
    })
  }

  const brushedCount = brushedRows(brushes).length

  // Reset every brush; the column settings stay
  const handleResetBrushes = () => {
    resetBrushes()
    logEvent({
      type: 'brush_clear',
      payload: {},
    })
  }

  if (!metadata || axisOptions.length < 2) {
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
          options={axisOptions}
          onChange={handleXAxisChange}
          label="X Axis"
          placeholder="Select X axis..."
        />

        {/* Y Axis Selector */}
        <Select
          value={yAxis}
          options={axisOptions}
          onChange={handleYAxisChange}
          label="Y Axis"
          placeholder="Select Y axis..."
        />
      </div>

      {/* Brushed rows and reset */}
      {brushedCount > 0 && (
        <div className="mt-4 flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-md">
          <span className="text-sm text-blue-800">
            {brushedCount} point(s) brushed
          </span>
          <button
            onClick={handleResetBrushes}
            className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            Reset brushes
          </button>
        </div>
      )}
    </div>
  )
}
