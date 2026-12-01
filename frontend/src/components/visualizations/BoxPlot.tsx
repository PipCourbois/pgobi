/**
 * BoxPlot
 *
 * One horizontal box per column: the box spans the middle half of the values, the line
 * inside it is the median, whiskers reach the furthest values within 1.5 box-widths, and
 * dots beyond are outliers. Each column is standardized (mean 0, spread 1) so all the
 * boxes share one axis. Brushed rows from any plot appear as amber ticks under each box.
 */

import { useMemo } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useFullRows } from '../../hooks/useFullRows'
import { useEmbeddingBrush } from '../../hooks/useEmbeddingBrush'
import { boxSummary } from '../../lib/boxStats'

const WIDTH = 480
const ROW_HEIGHT = 36
const LABEL_WIDTH = 90
const MARGIN = { top: 8, right: 16, bottom: 26 }
const BOX_COLOUR = '#bfdbfe'
const BOX_EDGE = '#2563eb'
const OUTLIER_COLOUR = '#6b7280'
const BRUSHED_COLOUR = '#f59e0b'
/** The axis runs this far either side of zero, in standard deviations */
const AXIS_LIMIT = 4

interface BoxPlotProps {
  dimensions: string[]
}

/** Each value in units of its column's standard deviation, from its column's mean */
function standardize(values: number[]): number[] {
  const finite = values.filter(Number.isFinite)
  if (finite.length === 0) return values.map(() => Number.NaN)
  const mean = finite.reduce((sum, value) => sum + value, 0) / finite.length
  const spread = Math.sqrt(finite.reduce((sum, value) => sum + (value - mean) ** 2, 0) / finite.length) || 1
  return values.map((value) => (value - mean) / spread)
}

export function BoxPlot({ dimensions }: BoxPlotProps) {
  const preview = useDatasetStore((state) => state.preview)
  const fullRows = useFullRows()
  const { brushedPointIds } = useEmbeddingBrush()

  const rows = useMemo(
    () => fullRows ?? (preview ? [...preview.head, ...preview.tail] : []),
    [fullRows, preview]
  )
  const columns = useMemo(
    () =>
      dimensions.map((column) => {
        const values = rows.map((row) => {
          const raw = row[column]
          return typeof raw === 'number' ? raw : Number.NaN
        })
        return { column, z: standardize(values) }
      }),
    [rows, dimensions]
  )
  const brushed = useMemo(() => new Set(brushedPointIds), [brushedPointIds])

  if (dimensions.length === 0) {
    return <p className="text-sm text-gray-600">Select at least one numeric column for the box plot.</p>
  }

  const plotWidth = WIDTH - LABEL_WIDTH - MARGIN.right
  const height = MARGIN.top + dimensions.length * ROW_HEIGHT + MARGIN.bottom
  const xFor = (z: number) => LABEL_WIDTH + ((z + AXIS_LIMIT) / (2 * AXIS_LIMIT)) * plotWidth

  return (
    <div>
      <p className="text-xs text-gray-500 mb-2">
        Columns standardized to a common axis (0 is the column mean, 1 is one standard deviation).
      </p>
      <svg width={WIDTH} height={height} role="img" aria-label="Box plot of selected columns">
        {columns.map(({ column, z }, i) => {
          const summary = boxSummary(z)
          const y = MARGIN.top + i * ROW_HEIGHT + ROW_HEIGHT / 2
          const brushedValues = z.filter((_, row) => brushed.has(row)).filter(Number.isFinite)
          if (summary === null) {
            return (
              <text key={column} x={0} y={y + 4} fontSize={11} fill="#4b5563">
                {column} (no values)
              </text>
            )
          }
          const boxTop = y - 7
          return (
            <g key={column}>
              <text x={0} y={y + 4} fontSize={11} fill="#374151">
                {column}
              </text>
              <line x1={xFor(summary.whiskerLow)} x2={xFor(summary.whiskerHigh)} y1={y} y2={y} stroke={BOX_EDGE} />
              <rect
                x={xFor(summary.q1)}
                y={boxTop}
                width={Math.max(1, xFor(summary.q3) - xFor(summary.q1))}
                height={14}
                fill={BOX_COLOUR}
                stroke={BOX_EDGE}
              />
              <line x1={xFor(summary.median)} x2={xFor(summary.median)} y1={boxTop} y2={boxTop + 14} stroke={BOX_EDGE} strokeWidth={2} />
              {summary.outliers.map((value, j) => (
                <circle key={j} cx={xFor(value)} cy={y} r={2.5} fill={OUTLIER_COLOUR} />
              ))}
              {brushedValues.map((value, j) => (
                <line
                  key={`b${j}`}
                  x1={xFor(value)}
                  x2={xFor(value)}
                  y1={y + 9}
                  y2={y + 15}
                  stroke={BRUSHED_COLOUR}
                  strokeWidth={1.5}
                />
              ))}
            </g>
          )
        })}
        <line
          x1={LABEL_WIDTH}
          x2={WIDTH - MARGIN.right}
          y1={height - MARGIN.bottom}
          y2={height - MARGIN.bottom}
          stroke="#9ca3af"
        />
        <text x={LABEL_WIDTH} y={height - 8} fontSize={11} fill="#4b5563">
          −{AXIS_LIMIT} SD
        </text>
        <text x={WIDTH - MARGIN.right} y={height - 8} fontSize={11} fill="#4b5563" textAnchor="end">
          +{AXIS_LIMIT} SD
        </text>
      </svg>
    </div>
  )
}
