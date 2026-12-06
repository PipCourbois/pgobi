/**
 * ParallelCoordinatesControls Component
 *
 * Provides UI controls for selecting which dimensions (columns)
 * to display in the parallel coordinates plot.
 *
 * With maxSelected set (SPLOM and parallel coordinates), the checkboxes stop at
 * that count and a "Suggest" button picks a spread-out set of columns.
 *
 * The list stays closed behind a one-line summary until the user opens it,
 * so it does not take the plot's room in the panel.
 */

import { useId, useMemo, useState } from 'react'
import { useNumericColumns } from '../../hooks/useNumericColumns'
import { useDatasetStore } from '../../stores/datasetStore'
import { useFullRows } from '../../hooks/useFullRows'
import { suggestDimensions } from '../../lib/dimensionSuggestion'

/** Column names shown in the closed summary before "+N more" */
const SUMMARY_COLUMNS = 4

/** The chosen columns in a few words: "a, b, c, d +3 more", or "none" */
export function columnSummary(columns: string[]): string {
  if (columns.length === 0) return 'none'
  const shown = columns.slice(0, SUMMARY_COLUMNS).join(', ')
  const rest = columns.length - SUMMARY_COLUMNS
  return rest > 0 ? `${shown} +${rest} more` : shown
}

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
  // Closed by default so the plot gets the panel's height; open when nothing is chosen yet
  const [isOpen, setIsOpen] = useState(selectedDimensions.length === 0)
  const listId = useId()
  const fullRows = useFullRows()

  // Get all numeric columns (parallel coordinates works best with numeric data)
  const numericColumns = useNumericColumns()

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
    <div className="mb-3 px-3 py-2 bg-gray-50 rounded-lg border border-gray-200">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-sm text-gray-700" title={selectedDimensions.join(', ')}>
          <span className="font-medium text-gray-900">Columns:</span> {columnSummary(selectedDimensions)}
          <span className="text-gray-500">
            {' '}· {selectedDimensions.length} of {numericColumns.length}
          </span>
        </p>
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          aria-expanded={isOpen}
          aria-controls={listId}
          className="shrink-0 px-2 py-1 text-xs border border-gray-300 rounded bg-white hover:bg-gray-100"
        >
          {isOpen ? 'Done' : 'Choose'}
        </button>
      </div>

      {isOpen && (
        <div id={listId} className="mt-2">
          <div className="flex justify-end gap-2 mb-1">
            {maxSelected === undefined ? (
              <button type="button" onClick={handleSelectAll} className="text-xs text-blue-600 hover:text-blue-700">
                Select All
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSuggest}
                disabled={sampleRows.length === 0}
                className="text-xs text-blue-600 hover:text-blue-700 disabled:text-gray-400"
              >
                Suggest {maxSelected}
              </button>
            )}
            <button type="button" onClick={handleClearAll} className="text-xs text-gray-600 hover:text-gray-700">
              Clear
            </button>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-x-2 max-h-40 overflow-y-auto">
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
                  <span className="truncate text-sm text-gray-700">{column}</span>
                </label>
              )
            })}
          </div>
          {maxSelected !== undefined && (
            <p className="mt-1 text-xs text-gray-500">Up to {maxSelected} in this plot</p>
          )}
        </div>
      )}

      {hiddenCount > 0 && (
        <p className="mt-1 text-xs text-amber-700">
          {hiddenCount} saved {hiddenCount === 1 ? 'column is' : 'columns are'} hidden because this plot
          shows at most {maxSelected}. Changing the selection keeps only the shown columns.
        </p>
      )}
    </div>
  )
}
