/**
 * ParallelCoordinatesControls Component
 *
 * Provides UI controls for selecting which dimensions (columns)
 * to display in the parallel coordinates plot.
 */

import { useMemo } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'

interface ParallelCoordinatesControlsProps {
  selectedDimensions: string[]
  onDimensionsChange: (dimensions: string[]) => void
}

export function ParallelCoordinatesControls({
  selectedDimensions,
  onDimensionsChange,
}: ParallelCoordinatesControlsProps) {
  const { metadata } = useDatasetStore()

  // Get all numeric columns (parallel coordinates works best with numeric data)
  const numericColumns = useMemo(() => {
    if (!metadata) return []
    return Object.entries(metadata.dtypes)
      .filter(([_, dtype]) => ['float64', 'int64'].includes(dtype))
      .map(([col, _]) => col)
  }, [metadata])

  // Handle checkbox toggle
  const handleToggle = (column: string) => {
    if (selectedDimensions.includes(column)) {
      // Remove dimension
      onDimensionsChange(selectedDimensions.filter((d) => d !== column))
    } else {
      // Add dimension
      onDimensionsChange([...selectedDimensions, column])
    }
  }

  // Handle select all
  const handleSelectAll = () => {
    onDimensionsChange(numericColumns)
  }

  // Handle clear all
  const handleClearAll = () => {
    onDimensionsChange([])
  }

  if (!metadata) {
    return (
      <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
        <p className="text-sm text-gray-500">Upload a dataset to select dimensions</p>
      </div>
    )
  }

  if (numericColumns.length === 0) {
    return (
      <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
        <p className="text-sm text-gray-500">No numeric columns available</p>
      </div>
    )
  }

  return (
    <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-gray-900">Dimensions</h3>
        <div className="flex gap-2">
          <button
            onClick={handleSelectAll}
            className="text-xs text-blue-600 hover:text-blue-700"
          >
            Select All
          </button>
          <button
            onClick={handleClearAll}
            className="text-xs text-gray-600 hover:text-gray-700"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="space-y-2 max-h-48 overflow-y-auto">
        {numericColumns.map((column) => (
          <label
            key={column}
            className="flex items-center gap-2 cursor-pointer hover:bg-gray-100 p-1 rounded"
          >
            <input
              type="checkbox"
              checked={selectedDimensions.includes(column)}
              onChange={() => handleToggle(column)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700">{column}</span>
          </label>
        ))}
      </div>

      <p className="mt-3 text-xs text-gray-500">
        {selectedDimensions.length} of {numericColumns.length} selected
      </p>
    </div>
  )
}
