/**
 * ScatterplotControls Component
 *
 * Control panel for scatterplot configuration:
 * - X/Y axis selection
 * - Future: Color/size encoding selection
 * - Future: Brush controls (clear selection)
 */

import { useMemo } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useVisualizationStore } from '../../stores/visualizationStore'
import { useActivityStore } from '../../stores/activityStore'
import { useEncodingStore } from '../../stores/encodingStore'
import { GLYPHS, type Glyph } from '../../lib/encodings'
import { Select } from '../common/Select'

export function ScatterplotControls() {
  const metadata = useDatasetStore((state) => state.metadata)
  const {
    xAxis,
    yAxis,
    setXAxis,
    setYAxis,
    brushedPointIds,
    clearBrush,
  } = useVisualizationStore()
  const colorEncoding = useEncodingStore((state) => state.encodings.colorBy)
  const sizeEncoding = useEncodingStore((state) => state.encodings.sizeBy)
  const glyph = useEncodingStore((state) => state.encodings.glyph)
  const glyphBy = useEncodingStore((state) => state.encodings.glyphBy)
  const filled = useEncodingStore((state) => state.encodings.filled)
  const filledBy = useEncodingStore((state) => state.encodings.filledBy)
  const setEncodings = useEncodingStore((state) => state.setEncodings)
  const logEvent = useActivityStore((state) => state.logEvent)

  // Get numeric columns for axis selection
  const numericColumns = useMemo(() => {
    if (!metadata) return []

    return Object.entries(metadata.dtypes)
      .filter(([_, dtype]) => ['float64', 'int64'].includes(dtype))
      .map(([col, _]) => ({
        value: col,
        label: col,
      }))
  }, [metadata])

  // Get categorical columns for color encoding
  const categoricalColumns = useMemo(() => {
    if (!metadata) return []

    const columns = Object.entries(metadata.dtypes)
      .filter(([_, dtype]) => dtype === 'object')
      .map(([col, _]) => ({
        value: col,
        label: col,
      }))

    // Add "None" option
    return [{ value: '', label: 'None' }, ...columns]
  }, [metadata])

  // Get numeric columns for size encoding (with "None" option)
  const sizeColumns = useMemo(() => {
    if (!metadata) return []

    const columns = Object.entries(metadata.dtypes)
      .filter(([_, dtype]) => ['float64', 'int64'].includes(dtype))
      .map(([col, _]) => ({
        value: col,
        label: col,
      }))

    // Add "None" option
    return [{ value: '', label: 'None' }, ...columns]
  }, [metadata])

  // Handle X axis change
  const handleXAxisChange = (column: string) => {
    setXAxis(column)
    logEvent({
      type: 'axis_change',
      payload: { axis: 'x', column },
    })
  }

  // Handle Y axis change
  const handleYAxisChange = (column: string) => {
    setYAxis(column)
    logEvent({
      type: 'axis_change',
      payload: { axis: 'y', column },
    })
  }

  // Handle color encoding change
  const handleColorEncodingChange = (column: string) => {
    setEncodings({ colorBy: column || null })
    logEvent({
      type: 'encoding_change',
      payload: { encoding: 'color', column: column || null },
    })
  }

  // Handle size encoding change
  const handleSizeEncodingChange = (column: string) => {
    setEncodings({ sizeBy: column || null })
    logEvent({
      type: 'encoding_change',
      payload: { encoding: 'size', column: column || null },
    })
  }

  // Glyph (shape) and fill encodings are shared by every point plot
  const handleGlyphChange = (value: string) => {
    setEncodings({ glyph: value as Glyph })
  }
  const handleGlyphByChange = (column: string) => {
    setEncodings({ glyphBy: column || null })
  }
  const handleFilledChange = (value: string) => {
    setEncodings({ filled: value === 'filled' })
  }
  const handleFilledByChange = (column: string) => {
    setEncodings({ filledBy: column || null })
  }

  // Handle clear brush
  const handleClearBrush = () => {
    clearBrush()
    logEvent({
      type: 'brush_clear',
      payload: {},
    })
  }

  if (!metadata || numericColumns.length < 2) {
    return null
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        Scatterplot Controls
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* X Axis Selector */}
        <Select
          value={xAxis}
          options={numericColumns}
          onChange={handleXAxisChange}
          label="X Axis"
          placeholder="Select X axis..."
        />

        {/* Y Axis Selector */}
        <Select
          value={yAxis}
          options={numericColumns}
          onChange={handleYAxisChange}
          label="Y Axis"
          placeholder="Select Y axis..."
        />

        {/* Color Encoding Selector */}
        <Select
          value={colorEncoding || ''}
          options={categoricalColumns}
          onChange={handleColorEncodingChange}
          label="Color By"
          placeholder="Select color encoding..."
        />

        {/* Size Encoding Selector */}
        <Select
          value={sizeEncoding || ''}
          options={sizeColumns}
          onChange={handleSizeEncodingChange}
          label="Size By"
          placeholder="Select size encoding..."
        />

        {/* Shape (glyph) */}
        <Select
          value={glyph}
          options={GLYPHS.map((shape) => ({ value: shape, label: shape }))}
          onChange={handleGlyphChange}
          label="Shape"
        />

        {/* Shape by a category */}
        <Select
          value={glyphBy || ''}
          options={categoricalColumns}
          onChange={handleGlyphByChange}
          label="Shape By"
          placeholder="Select shape column..."
        />

        {/* Filled or hollow */}
        <Select
          value={filled ? 'filled' : 'hollow'}
          options={[
            { value: 'filled', label: 'Filled' },
            { value: 'hollow', label: 'Hollow' },
          ]}
          onChange={handleFilledChange}
          label="Fill"
        />

        {/* Fill by a column */}
        <Select
          value={filledBy || ''}
          options={[
            { value: '', label: 'None' },
            ...(metadata?.columns ?? []).map((column) => ({ value: column, label: column })),
          ]}
          onChange={handleFilledByChange}
          label="Fill By"
          placeholder="Select fill column..."
        />
      </div>

      {/* Brush Info and Clear Button */}
      {brushedPointIds.length > 0 && (
        <div className="mt-4 flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-md">
          <span className="text-sm text-blue-800">
            {brushedPointIds.length} point(s) selected
          </span>
          <button
            onClick={handleClearBrush}
            className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            Clear Selection
          </button>
        </div>
      )}
    </div>
  )
}
