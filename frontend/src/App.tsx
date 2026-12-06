/**
 * Root App component
 *
 * - If no dataset: show FileUpload
 * - If dataset loaded: show the dataset preview and the workspace (pages of
 *   free-form plot panels), then the activity log
 */

import { useEffect } from 'react'
import { useDatasetStore } from './stores/datasetStore'
import { useVisualizationStore } from './stores/visualizationStore'
import { useActivityStore } from './stores/activityStore'
import FileUpload from './components/upload/FileUpload'
import DatasetPreview from './components/upload/DatasetPreview'
import { ActivityLog } from './components/common/ActivityLog'
import { ResetAllButton } from './components/common/ResetAllButton'
import { SessionControls } from './components/common/SessionControls'
import { ThemePicker } from './components/common/ThemePicker'
import { WorkspaceView } from './components/workspace/WorkspaceView'
import { useNumericColumns } from './hooks/useNumericColumns'

function App() {
  const { currentDatasetId, metadata, preview, clearDataset } = useDatasetStore()
  const { setXAxis, setYAxis, reset } = useVisualizationStore()
  const { exportLog, events } = useActivityStore()

  // Numeric columns (including transformed ones); plots use them as their defaults
  const numericColumns = useNumericColumns()

  // Initialize default axes when a dataset loads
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
          <div className="flex items-center gap-3">
            <ThemePicker />
            {/* Export Activity Log button - always visible */}
            <button
              onClick={handleExportLog}
              disabled={events.length === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
              title={`Export ${events.length} activity event(s)`}
            >
              Export Log ({events.length})
            </button>
            <SessionControls />
            <ResetAllButton onExportLog={handleExportLog} />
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
          // Dataset loaded - show preview and the workspace
          <div className="space-y-8">
            <DatasetPreview metadata={metadata!} preview={preview!} />

            {numericColumns.length >= 2 ? (
              <WorkspaceView numericColumns={numericColumns} />
            ) : (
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
