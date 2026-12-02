/**
 * PointInspector
 *
 * Opened by Shift-clicking a point in a scatterplot. Shows every column of that row and
 * lets the user write a label for it. The label then appears on that point in every plot.
 */

import { useState } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useLabelStore } from '../../stores/labelStore'
import { useActivityStore } from '../../stores/activityStore'
import { useFullRows } from '../../hooks/useFullRows'

export function PointInspector() {
  const inspectedRow = useLabelStore((state) => state.inspectedRow)
  const metadata = useDatasetStore((state) => state.metadata)

  if (inspectedRow === null || !metadata) return null

  // Keyed by row, so switching to another point starts with that point's label in the box
  return <InspectorCard key={inspectedRow} rowIndex={inspectedRow} columns={metadata.columns} />
}

interface InspectorCardProps {
  rowIndex: number
  columns: string[]
}

function InspectorCard({ rowIndex, columns }: InspectorCardProps) {
  const fullRows = useFullRows()
  const savedLabel = useLabelStore((state) => state.labels[String(rowIndex)] ?? '')
  const setLabel = useLabelStore((state) => state.setLabel)
  const inspectRow = useLabelStore((state) => state.inspectRow)
  const logEvent = useActivityStore((state) => state.logEvent)
  const [draft, setDraft] = useState(savedLabel)

  const row = fullRows?.[rowIndex]

  const handleSave = () => {
    const trimmed = draft.trim()
    setLabel(rowIndex, trimmed)
    logEvent({ type: 'label_change', payload: { rowIndex, label: trimmed === '' ? null : trimmed } })
  }

  return (
    <aside
      className="fixed right-4 bottom-4 w-96 max-h-[70vh] overflow-auto z-40 bg-white rounded-lg shadow-lg border border-gray-200 p-4"
      aria-label="Point inspector"
    >
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-sm font-medium text-gray-900">Row {rowIndex + 1}</h3>
        <button
          type="button"
          onClick={() => inspectRow(null)}
          aria-label="Close inspector"
          className="text-gray-500 hover:text-gray-900"
        >
          ×
        </button>
      </div>

      {!row ? (
        <p className="text-sm text-gray-500">Loading the row…</p>
      ) : (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm mb-4">
          {columns.map((column) => (
            <div key={column} className="contents">
              <dt className="text-gray-500">{column}</dt>
              <dd className="text-gray-900 break-all">{String(row[column] ?? '—')}</dd>
            </div>
          ))}
        </dl>
      )}

      <label className="flex flex-col gap-1 text-sm">
        Label
        <input
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Short note for this point"
          className="border border-gray-300 rounded px-2 py-1"
        />
      </label>
      <div className="flex gap-2 mt-2">
        <button
          type="button"
          onClick={handleSave}
          className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-100"
        >
          Save label
        </button>
        <button
          type="button"
          onClick={() => setDraft('')}
          className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-100"
        >
          Clear
        </button>
      </div>
    </aside>
  )
}
