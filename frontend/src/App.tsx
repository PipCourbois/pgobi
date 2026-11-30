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

import { useMemo, useEffect, useRef, useState } from 'react'
import { useDatasetStore } from './stores/datasetStore'
import { useVisualizationStore } from './stores/visualizationStore'
import { useActivityStore } from './stores/activityStore'
import FileUpload from './components/upload/FileUpload'
import DatasetPreview from './components/upload/DatasetPreview'
import { Scatterplot } from './components/visualizations/Scatterplot'
import { ScatterplotControls } from './components/visualizations/ScatterplotControls'
import { ParallelCoordinates } from './components/visualizations/ParallelCoordinates'
import { ParallelCoordinatesControls } from './components/visualizations/ParallelCoordinatesControls'
import { SPLOM } from './components/visualizations/SPLOM'
import { ExportButtons } from './components/common/ExportButtons'
import { ActivityLog } from './components/common/ActivityLog'
import { TourPlot } from './components/visualizations/TourPlot'
import { PcaPlot } from './components/visualizations/PcaPlot'
import { TsneView } from './components/visualizations/TsneView'
import { UmapView } from './components/visualizations/UmapView'

function App() {
  const { currentDatasetId, metadata, preview, clearDataset } = useDatasetStore()
  const { setXAxis, setYAxis, reset } = useVisualizationStore()
  const { exportLog, events } = useActivityStore()

  // State for parallel coordinates dimensions
  const [selectedDimensions, setSelectedDimensions] = useState<string[]>([])

  // State for SPLOM dimensions
  const [splomDimensions, setSplomDimensions] = useState<string[]>([])

  // Containers around each plot, used by the export buttons to find the SVG
  const scatterplotRef = useRef<HTMLDivElement>(null)
  const parallelRef = useRef<HTMLDivElement>(null)
  const splomRef = useRef<HTMLDivElement>(null)

  // Find first 2 numeric columns for default scatterplot axes
  const numericColumns = useMemo(() => {
    if (!metadata) return []

    return Object.entries(metadata.dtypes)
      .filter(([_, dtype]) => ['float64', 'int64'].includes(dtype))
      .map(([col, _]) => col)
  }, [metadata])

  // Initialize default axes and dimensions when dataset loads
  useEffect(() => {
    if (metadata && numericColumns.length >= 2) {
      setXAxis(numericColumns[0])
      setYAxis(numericColumns[1])
      // Initialize parallel coordinates with all numeric columns
      setSelectedDimensions(numericColumns)
      // Initialize SPLOM with first 3-4 numeric columns (or all if less)
      setSplomDimensions(numericColumns.slice(0, Math.min(4, numericColumns.length)))
    }
  }, [metadata, numericColumns, setXAxis, setYAxis])

  // Handle clearing dataset and visualization state
  const handleClearDataset = () => {
    clearDataset()
    reset()
    setSelectedDimensions([])
    setSplomDimensions([])
  }

  // Handle exporting activity log to JSON file
  const handleExportLog = () => {
    const exportedData = exportLog()
    const blob = new Blob([JSON.stringify(exportedData, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `pgobi-activity-log-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">pgobi</h1>
          <div className="flex gap-3">
            {/* Export Activity Log button - always visible */}
            <button
              onClick={handleExportLog}
              disabled={events.length === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
              title={`Export ${events.length} activity event(s)`}
            >
              Export Log ({events.length})
            </button>
            {/* New Dataset button - only visible when dataset loaded */}
            {currentDatasetId && (
              <button
                onClick={handleClearDataset}
                className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
              >
                New Dataset
              </button>
            )}
          </div>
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
                <ExportButtons containerRef={scatterplotRef} plotName="scatterplot" />
                <div ref={scatterplotRef}>
                  <Scatterplot />
                </div>
              </div>
            )}

            {/* Parallel Coordinates - only if we have at least 2 numeric columns */}
            {numericColumns.length >= 2 && (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  Parallel Coordinates
                </h2>
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                  {/* Controls sidebar */}
                  <div className="lg:col-span-1">
                    <ParallelCoordinatesControls
                      selectedDimensions={selectedDimensions}
                      onDimensionsChange={setSelectedDimensions}
                    />
                  </div>
                  {/* Visualization area */}
                  <div className="lg:col-span-3 bg-white rounded-lg shadow p-4">
                    <ExportButtons containerRef={parallelRef} plotName="parallel-coordinates" />
                    <div ref={parallelRef}>
                      <ParallelCoordinates dimensions={selectedDimensions} />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SPLOM - only if we have at least 2 numeric columns */}
            {numericColumns.length >= 2 && (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  Scatterplot Matrix (SPLOM)
                </h2>
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                  {/* Controls sidebar */}
                  <div className="lg:col-span-1">
                    <ParallelCoordinatesControls
                      selectedDimensions={splomDimensions}
                      onDimensionsChange={setSplomDimensions}
                    />
                  </div>
                  {/* Visualization area */}
                  <div className="lg:col-span-3 bg-white rounded-lg shadow p-4">
                    <ExportButtons containerRef={splomRef} plotName="splom" />
                    <div ref={splomRef}>
                      <SPLOM dimensions={splomDimensions} />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Grand tour - uses all numeric columns, needs at least 3 */}
            {numericColumns.length >= 3 && (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  Grand Tour
                </h2>
                <div className="bg-white rounded-lg shadow p-4">
                  <TourPlot dimensions={numericColumns} />
                </div>
              </div>
            )}

            {/* Principal components - uses all numeric columns, needs at least 2 */}
            {numericColumns.length >= 2 && (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  Principal Components (PCA)
                </h2>
                <div className="bg-white rounded-lg shadow p-4">
                  <PcaPlot dimensions={numericColumns} />
                </div>
              </div>
            )}

            {/* t-SNE - uses all numeric columns, needs at least 2 */}
            {numericColumns.length >= 2 && (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  t-SNE Embedding
                </h2>
                <div className="bg-white rounded-lg shadow p-4">
                  <TsneView dimensions={numericColumns} />
                </div>
              </div>
            )}

            {/* UMAP - uses all numeric columns, needs at least 2 */}
            {numericColumns.length >= 2 && (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  UMAP Embedding
                </h2>
                <div className="bg-white rounded-lg shadow p-4">
                  <UmapView dimensions={numericColumns} />
                </div>
              </div>
            )}

            {/* Warning if not enough numeric columns */}
            {numericColumns.length < 2 && (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-md">
                <p className="text-sm text-yellow-800">
                  Dataset needs at least 2 numeric columns to display visualizations.
                  Found {numericColumns.length} numeric column(s).
                </p>
              </div>
            )}
          </div>
        )}

        {/* Activity log - always visible, newest events first */}
        <div className="mt-8">
          <ActivityLog />
        </div>
      </main>
    </div>
  )
}

export default App
