/**
 * Root App component
 *
 * Phase 1a: Simple conditional rendering
 * - If no dataset: show FileUpload
 * - If dataset loaded: show DatasetPreview
 *
 * Phase 1b: Add scatterplot visualization
 * - Show scatterplot using first 2 numeric columns
 *
 * Phase 1c: Add controls and state management
 * - ScatterplotControls for axis selection
 * - Brush selection (future)
 */

import { useMemo, useEffect } from 'react'
import { useDatasetStore } from './stores/datasetStore'
import { useVisualizationStore } from './stores/visualizationStore'
import FileUpload from './components/upload/FileUpload'
import DatasetPreview from './components/upload/DatasetPreview'
import { Scatterplot } from './components/visualizations/Scatterplot'
import { ScatterplotControls } from './components/visualizations/ScatterplotControls'

function App() {
  const { currentDatasetId, metadata, preview, clearDataset } = useDatasetStore()
  const { setXAxis, setYAxis, reset } = useVisualizationStore()

  // Find first 2 numeric columns for default scatterplot axes
  const numericColumns = useMemo(() => {
    if (!metadata) return []

    return Object.entries(metadata.dtypes)
      .filter(([_, dtype]) => ['float64', 'int64'].includes(dtype))
      .map(([col, _]) => col)
  }, [metadata])

  // Initialize default axes when dataset loads
  useEffect(() => {
    if (metadata && numericColumns.length >= 2) {
      setXAxis(numericColumns[0])
      setYAxis(numericColumns[1])
    }
  }, [metadata, numericColumns, setXAxis, setYAxis])

  // Handle clearing dataset and visualization state
  const handleClearDataset = () => {
    clearDataset()
    reset()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">pgobi</h1>
          {currentDatasetId && (
            <button
              onClick={handleClearDataset}
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
            >
              New Dataset
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!currentDatasetId ? (
          // No dataset loaded - show upload
          <FileUpload />
        ) : (
          // Dataset loaded - show preview and scatterplot
          <div className="space-y-8">
            <DatasetPreview metadata={metadata!} preview={preview!} />

            {/* Scatterplot - only if we have at least 2 numeric columns */}
            {numericColumns.length >= 2 && (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  Scatterplot Preview
                </h2>
                <ScatterplotControls />
                <Scatterplot />
              </div>
            )}

            {/* Warning if not enough numeric columns */}
            {numericColumns.length < 2 && (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-md">
                <p className="text-sm text-yellow-800">
                  Dataset needs at least 2 numeric columns to display a scatterplot.
                  Found {numericColumns.length} numeric column(s).
                </p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

export default App
