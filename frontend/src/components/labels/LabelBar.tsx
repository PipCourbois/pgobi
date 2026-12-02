/**
 * LabelBar
 *
 * Shows how many points are labelled and exports the dataset as CSV with a label column.
 * Labels are added by Shift-clicking a point (see PointInspector).
 */

import { useDatasetStore } from '../../stores/datasetStore'
import { useLabelStore } from '../../stores/labelStore'
import { useFullRows } from '../../hooks/useFullRows'
import { labelledCsv } from '../../lib/labels'
import { downloadBlob } from '../../lib/export'

const EXPORT_FILENAME = 'pgobi-labelled.csv'

export function LabelBar() {
  const metadata = useDatasetStore((state) => state.metadata)
  const labels = useLabelStore((state) => state.labels)
  const fullRows = useFullRows()
  const labelCount = Object.keys(labels).length

  if (!metadata) return null

  const handleExport = () => {
    if (!fullRows) return
    const csv = labelledCsv(metadata.columns, fullRows, labels)
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), EXPORT_FILENAME)
  }

  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span className="text-gray-700">
        Labelled points: {labelCount}
        <span className="text-gray-500"> (Shift-click a point to label it)</span>
      </span>
      <button
        type="button"
        onClick={handleExport}
        disabled={!fullRows}
        className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-50"
      >
        Export labelled CSV
      </button>
    </div>
  )
}
