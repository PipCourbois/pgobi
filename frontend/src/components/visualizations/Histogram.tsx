/**
 * Histogram
 *
 * One numeric column as bars. Brushed rows from any plot show as an amber part of
 * each bar, so brushing in a 2-D plot highlights the same rows here.
 */

import { useMemo } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useFullRows } from '../../hooks/useFullRows'
import { useEmbeddingBrush } from '../../hooks/useEmbeddingBrush'
import { histogramBins, MAX_BIN_COUNT, MIN_BIN_COUNT } from '../../lib/distribution'
import { rowsInRange } from '../../lib/rangeBrush'
import { RangeBrush } from './RangeBrush'
import { useTheme } from '../../hooks/useTheme'
import { plotSurfaceProps } from '../../lib/theme'

const WIDTH = 480
const HEIGHT = 240
const MARGIN = { top: 12, right: 12, bottom: 28, left: 40 }

interface HistogramProps {
  column: string | null
  bins: number
  numericColumns: string[]
  onColumnChange: (column: string) => void
  onBinsChange: (bins: number) => void
}

export function Histogram({ column, bins, numericColumns, onColumnChange, onBinsChange }: HistogramProps) {
  const theme = useTheme()
  const preview = useDatasetStore((state) => state.preview)
  const fullRows = useFullRows()
  const { brushedPointIds, handleBrushEnd } = useEmbeddingBrush()

  const rows = useMemo(
    () => fullRows ?? (preview ? [...preview.head, ...preview.tail] : []),
    [fullRows, preview]
  )
  const values = useMemo(
    () =>
      column === null
        ? []
        : rows.map((row) => {
            const raw = row[column]
            return typeof raw === 'number' ? raw : Number.NaN
          }),
    [rows, column]
  )
  const histogram = useMemo(() => histogramBins(values, bins), [values, bins])
  const brushed = useMemo(() => new Set(brushedPointIds), [brushedPointIds])

  if (column === null) {
    return <p className="text-sm text-gray-600">Dataset has no numeric columns to plot.</p>
  }

  const plotWidth = WIDTH - MARGIN.left - MARGIN.right
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom
  const maxCount = Math.max(1, ...histogram.map((bin) => bin.rows.length))
  const barWidth = plotWidth / Math.max(1, histogram.length)
  const heightFor = (count: number) => (plotHeight * count) / maxCount
  const xMin = histogram[0]?.x0 ?? 0
  const xMax = histogram[histogram.length - 1]?.x1 ?? 0

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4 mb-2 text-sm">
        <label className="flex items-center gap-2">
          Column
          <select
            value={column}
            onChange={(event) => onColumnChange(event.target.value)}
            className="border border-gray-300 rounded px-2 py-1"
          >
            {numericColumns.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          Bins
          <input
            type="range"
            min={MIN_BIN_COUNT}
            max={MAX_BIN_COUNT}
            step={1}
            value={bins}
            onChange={(event) => onBinsChange(Number(event.target.value))}
          />
          <span className="tabular-nums w-8">{bins}</span>
        </label>
      </div>
      <svg width={WIDTH} height={HEIGHT} {...plotSurfaceProps(theme)} role="img" aria-label={`Histogram of ${column}`}>
        <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
          {histogram.map((bin, i) => {
            const brushedCount = bin.rows.filter((row) => brushed.has(row)).length
            const x = i * barWidth
            return (
              <g key={i}>
                <title>
                  {`${bin.x0.toFixed(2)} to ${bin.x1.toFixed(2)}: ${bin.rows.length} rows, ${brushedCount} brushed`}
                </title>
                <rect
                  x={x + 1}
                  y={plotHeight - heightFor(bin.rows.length)}
                  width={Math.max(0, barWidth - 2)}
                  height={heightFor(bin.rows.length)}
                  fill={theme.colours.barFill}
                />
                {brushedCount > 0 && (
                  <rect
                    x={x + 1}
                    y={plotHeight - heightFor(brushedCount)}
                    width={Math.max(0, barWidth - 2)}
                    height={heightFor(brushedCount)}
                    fill={theme.colours.brushed}
                  />
                )}
              </g>
            )
          })}
          <RangeBrush
            width={plotWidth}
            height={plotHeight}
            domain={[xMin, xMax]}
            onRange={(low, high) => handleBrushEnd(rowsInRange(values, low, high))}
          />
          <line x1={0} y1={plotHeight} x2={plotWidth} y2={plotHeight} stroke={theme.colours.axisLine} />
          <text x={0} y={plotHeight + 16} fontSize={theme.fonts.label} fill={theme.colours.textMuted}>
            {xMin.toFixed(2)}
          </text>
          <text x={plotWidth} y={plotHeight + 16} fontSize={theme.fonts.label} fill={theme.colours.textMuted} textAnchor="end">
            {xMax.toFixed(2)}
          </text>
          <text x={-6} y={10} fontSize={theme.fonts.label} fill={theme.colours.textMuted} textAnchor="end">
            {maxCount}
          </text>
          <text x={-6} y={plotHeight} fontSize={theme.fonts.label} fill={theme.colours.textMuted} textAnchor="end">
            0
          </text>
        </g>
      </svg>
    </div>
  )
}
