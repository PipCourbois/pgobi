/**
 * EncodingBar Component
 *
 * Shared controls for every plot in the workspace: Colour By, Size By, Shape By
 * and Fill By for unbrushed rows, plus the style a new brush will take and a
 * Reset brushes button. Brushing adds a brush; the most recent brush wins where
 * brushes overlap.
 */

import { useMemo } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useEncodingStore } from '../../stores/encodingStore'
import { useBrushStore } from '../../stores/brushStore'
import { useActivityStore } from '../../stores/activityStore'
import { GLYPHS, type Glyph } from '../../lib/encodings'
import { brushedRows } from '../../lib/brushes'
import { Select } from '../common/Select'

export function EncodingBar() {
  const metadata = useDatasetStore((state) => state.metadata)
  const encodings = useEncodingStore((state) => state.encodings)
  const setEncodings = useEncodingStore((state) => state.setEncodings)
  const brushes = useBrushStore((state) => state.brushes)
  const brushStyle = useBrushStore((state) => state.brushStyle)
  const setBrushStyle = useBrushStore((state) => state.setBrushStyle)
  const resetBrushes = useBrushStore((state) => state.resetBrushes)
  const logEvent = useActivityStore((state) => state.logEvent)

  const numericOptions = useMemo(() => {
    if (!metadata) return []
    return [
      { value: '', label: 'None' },
      ...Object.entries(metadata.dtypes)
        .filter(([_, dtype]) => ['float64', 'int64'].includes(dtype))
        .map(([col]) => ({ value: col, label: col })),
    ]
  }, [metadata])

  const categoricalOptions = useMemo(() => {
    if (!metadata) return []
    return [
      { value: '', label: 'None' },
      ...Object.entries(metadata.dtypes)
        .filter(([_, dtype]) => dtype === 'object')
        .map(([col]) => ({ value: col, label: col })),
    ]
  }, [metadata])

  const allColumnOptions = useMemo(
    () => [
      { value: '', label: 'None' },
      ...(metadata?.columns ?? []).map((column) => ({ value: column, label: column })),
    ],
    [metadata]
  )

  if (!metadata) return null

  const brushedCount = brushedRows(brushes).length

  const changeColumnEncoding = (
    encoding: 'color' | 'size' | 'shape' | 'fill',
    key: 'colorBy' | 'sizeBy' | 'glyphBy' | 'filledBy',
    column: string
  ) => {
    setEncodings({ [key]: column || null })
    logEvent({
      type: 'encoding_change',
      payload: { encoding, column: column || null },
    })
  }

  const handleResetBrushes = () => {
    resetBrushes()
    logEvent({ type: 'brush_clear', payload: {} })
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-2">Unbrushed rows</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Select
            value={encodings.colorBy || ''}
            options={categoricalOptions}
            onChange={(column) => changeColumnEncoding('color', 'colorBy', column)}
            label="Colour By"
            placeholder="Select colour column..."
          />
          <Select
            value={encodings.sizeBy || ''}
            options={numericOptions}
            onChange={(column) => changeColumnEncoding('size', 'sizeBy', column)}
            label="Size By"
            placeholder="Select size column..."
          />
          <Select
            value={encodings.glyphBy || ''}
            options={categoricalOptions}
            onChange={(column) => changeColumnEncoding('shape', 'glyphBy', column)}
            label="Shape By"
            placeholder="Select shape column..."
          />
          <Select
            value={encodings.filledBy || ''}
            options={allColumnOptions}
            onChange={(column) => changeColumnEncoding('fill', 'filledBy', column)}
            label="Fill By"
            placeholder="Select fill column..."
          />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-2">New brush style</h3>
        <div className="flex flex-wrap items-end gap-4">
          <label className="flex flex-col text-sm text-gray-700">
            Colour
            <input
              type="color"
              value={brushStyle.colour}
              onChange={(event) => setBrushStyle({ ...brushStyle, colour: event.target.value })}
              className="h-9 w-16 border border-gray-300 rounded"
            />
          </label>
          <Select
            value={brushStyle.shape}
            options={GLYPHS.map((shape) => ({ value: shape, label: shape }))}
            onChange={(value) => setBrushStyle({ ...brushStyle, shape: value as Glyph })}
            label="Shape"
          />
          <Select
            value={brushStyle.filled ? 'filled' : 'hollow'}
            options={[
              { value: 'filled', label: 'Filled' },
              { value: 'hollow', label: 'Hollow' },
            ]}
            onChange={(value) => setBrushStyle({ ...brushStyle, filled: value === 'filled' })}
            label="Fill"
          />
          <button
            type="button"
            onClick={handleResetBrushes}
            disabled={brushedCount === 0}
            className="px-3 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            Reset brushes ({brushedCount})
          </button>
        </div>
      </div>
    </div>
  )
}
