/**
 * TransformPanel
 *
 * Creates variable transformations from the dataset's numeric columns. Each one adds a
 * column next to the original, which then appears in every column picker. Undo removes
 * the most recent transform; Remove takes out any one of them. Every change is logged.
 */

import { useState } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useTransformStore } from '../../stores/transformStore'
import { useActivityStore } from '../../stores/activityStore'
import { useNumericColumns } from '../../hooks/useNumericColumns'
import {
  TRANSFORM_KINDS,
  TRANSFORM_LABELS,
  transformName,
  type TransformKind,
} from '../../lib/transformations'

const DEFAULT_LAMBDA = 0.5

export function TransformPanel() {
  const metadata = useDatasetStore((state) => state.metadata)
  const transforms = useTransformStore((state) => state.transforms)
  const addTransform = useTransformStore((state) => state.addTransform)
  const undoTransform = useTransformStore((state) => state.undoTransform)
  const removeTransform = useTransformStore((state) => state.removeTransform)
  const logEvent = useActivityStore((state) => state.logEvent)
  const numericColumns = useNumericColumns()

  // Only the dataset's own columns can be transformed; transformed columns are not chained
  const sourceOptions = numericColumns.filter((column) => metadata?.columns.includes(column))
  const [source, setSource] = useState<string>('')
  const [kind, setKind] = useState<TransformKind>('log')
  const [lambdaText, setLambdaText] = useState<string>(String(DEFAULT_LAMBDA))
  const [message, setMessage] = useState<string>('')

  if (!metadata || sourceOptions.length === 0) return null

  const chosenSource = sourceOptions.includes(source) ? source : sourceOptions[0]
  const parsedLambda = Number(lambdaText)
  const lambda = Number.isFinite(parsedLambda) ? parsedLambda : DEFAULT_LAMBDA

  const handleApply = () => {
    const added = addTransform({ source: chosenSource, kind, lambda })
    if (!added) {
      setMessage(`${transformName({ source: chosenSource, kind, lambda })} already exists`)
      return
    }
    setMessage('')
    logEvent({ type: 'transform_change', payload: { action: 'add', name: transformName(added) } })
  }

  const handleUndo = () => {
    const removed = undoTransform()
    if (removed) {
      setMessage('')
      logEvent({ type: 'transform_change', payload: { action: 'undo', name: transformName(removed) } })
    }
  }

  const handleRemove = (id: string, name: string) => {
    removeTransform(id)
    logEvent({ type: 'transform_change', payload: { action: 'remove', name } })
  }

  return (
    <section className="bg-white rounded-lg shadow p-3 space-y-3" aria-label="Variable transformations">
      <h3 className="text-sm font-medium text-gray-900">Transformations</h3>

      <div className="flex flex-wrap items-end gap-3 text-sm">
        <label className="flex flex-col gap-1">
          Column
          <select
            value={chosenSource}
            onChange={(event) => setSource(event.target.value)}
            className="border border-gray-300 rounded px-2 py-1"
          >
            {sourceOptions.map((column) => (
              <option key={column} value={column}>
                {column}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          Transform
          <select
            value={kind}
            onChange={(event) => setKind(event.target.value as TransformKind)}
            className="border border-gray-300 rounded px-2 py-1"
          >
            {TRANSFORM_KINDS.map((option) => (
              <option key={option} value={option}>
                {TRANSFORM_LABELS[option]}
              </option>
            ))}
          </select>
        </label>

        {kind === 'boxcox' && (
          <label className="flex flex-col gap-1">
            λ
            <input
              type="number"
              step="0.1"
              value={lambdaText}
              onChange={(event) => setLambdaText(event.target.value)}
              className="border border-gray-300 rounded px-2 py-1 w-24"
            />
          </label>
        )}

        <button
          type="button"
          onClick={handleApply}
          className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-100"
        >
          Apply
        </button>
        <button
          type="button"
          onClick={handleUndo}
          disabled={transforms.length === 0}
          className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-50"
        >
          Undo last
        </button>
      </div>

      {message && <p className="text-sm text-amber-700">{message}</p>}

      {transforms.length === 0 ? (
        <p className="text-sm text-gray-500">
          No transformations yet. The original columns are always kept.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2 text-sm">
          {transforms.map((transform) => {
            const name = transformName(transform)
            return (
              <li
                key={transform.id}
                className="flex items-center gap-2 border border-gray-200 rounded px-2 py-1"
              >
                <span>{name}</span>
                <button
                  type="button"
                  onClick={() => handleRemove(transform.id, name)}
                  aria-label={`Remove ${name}`}
                  className="text-gray-500 hover:text-gray-900"
                >
                  ×
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
