/**
 * ParallelCoordinatesControls Component
 *
 * Provides UI controls for selecting which dimensions (columns)
 * to display in the parallel coordinates plot.
 *
 * With maxSelected set (SPLOM and parallel coordinates), the checkboxes stop at
 * that count and a "Suggest" button picks a spread-out set of columns.
 */

import { useMemo } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useFullRows } from '../../hooks/useFullRows'
import { suggestDimensions } from '../../lib/dimensionSuggestion'

interface ParallelCoordinatesControlsProps {
  selectedDimensions: string[]
  onDimensionsChange: (dimensions: string[]) => void
  /** Most columns the plot shows; the checkboxes stop at this count */
  maxSelected?: number
  /** Saved columns beyond maxSelected that the plot is not showing */
  hiddenCount?: number
}

export function ParallelCoordinatesControls({
  selectedDimensions,
  onDimensionsChange,
  maxSelected,
  hiddenCount = 0,
}: ParallelCoordinatesControlsProps) {
  const { metadata, preview } = useDatasetStore()
  const fullRows = useFullRows()

  // Get all numeric columns (parallel coordinates works best with numeric data)
  const numericColumns = useMemo(() => {
    if (!metadata) return []
    return Object.entries(metadata.dtypes)
      .filter(([_, dtype]) => ['float64', 'int64'].includes(dtype))
      .map(([col, _]) => col)
  }, [metadata])

  // Rows used to score columns for suggestions: all rows once loaded, the preview until then
  const sampleRows = useMemo(
    () => fullRows ?? (preview ? [...preview.head, ...preview.tail] : []),
    [fullRows, preview]
  )

  const atLimit = maxSelected !== undefined && selectedDimensions.length >= maxSelected

  // Handle checkbox toggle
  const handleToggle = (column: string) => {
    if (selectedDimensions.includes(column)) {
      // Remove dimension
      onDimensionsChange(selectedDimensions.filter((d) => d !== column))
    } else if (!atLimit) {
      // Add dimension
      onDimensionsChange([...selectedDimensions, column])
    }
  }

  // Handle select all
  const handleSelectAll = () => {
    onDimensionsChange(numericColumns)
  }

  // Replace the selection with a spread-out set of columns
  const handleSuggest = () => {
    if (maxSelected === undefined) return
    onDimensionsChange(suggestDimensions(sampleRows, numericColumns, maxSelected))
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
          {maxSelected === undefined ? (
            <button
              onClick={handleSelectAll}
              className="text-xs text-blue-600 hover:text-blue-700"
            >
              Select All
            </button>
          ) : (
            <button
              onClick={handleSuggest}
              disabled={sampleRows.length === 0}
              className="text-xs text-blue-600 hover:text-blue-700 disabled:text-gray-400"
            >
              Suggest {maxSelected}
            </button>
          )}
          <button
            onClick={handleClearAll}
            className="text-xs text-gray-600 hover:text-gray-700"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="space-y-2 max-h-48 overflow-y-auto">
        {numericColumns.map((column) => {
          const isSelected = selectedDimensions.includes(column)
          const isDisabled = !isSelected && atLimit
          return (
            <label
              key={column}
              className={`flex items-center gap-2 p-1 rounded ${
                isDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-gray-100'
              }`}
            >
              <input
                type="checkbox"
                checked={isSelected}
                disabled={isDisabled}
                onChange={() => handleToggle(column)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700">{column}</span>
            </label>
          )
        })}
      </div>

      <p className="mt-3 text-xs text-gray-500">
        {selectedDimensions.length} of {numericColumns.length} selected
        {maxSelected !== undefined && ` (up to ${maxSelected} in this plot)`}
      </p>
      {hiddenCount > 0 && (
        <p className="mt-1 text-xs text-amber-700">
          {hiddenCount} saved {hiddenCount === 1 ? 'column is' : 'columns are'} hidden because this plot
          shows at most {maxSelected}. Changing the selection keeps only the shown columns.
        </p>
      )}
    </div>
  )
}
