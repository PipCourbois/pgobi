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
import { boxSummary, standardize } from '../../lib/boxStats'
import { useTheme } from '../../hooks/useTheme'
import { plotSurfaceProps } from '../../lib/theme'
import { usePlotSize } from '../../hooks/usePlotSize'

/** Size before the panel is measured, and in unit tests */
const FALLBACK_SIZE = { width: 480, height: 240 }
const ROW_HEIGHT = 36
const LABEL_WIDTH = 90
const MARGIN = { top: 8, right: 16, bottom: 26 }
/** The axis runs this far either side of zero, in standard deviations */
const AXIS_LIMIT = 4

interface BoxPlotProps {
  dimensions: string[]
}

export function BoxPlot({ dimensions }: BoxPlotProps) {
  const theme = useTheme()
  // One row per column: the plot fills the width, and the panel scrolls when the rows need more height
  const { roomRef, roomProps, size } = usePlotSize(FALLBACK_SIZE, {
    minHeight: MARGIN.top + Math.max(1, dimensions.length) * ROW_HEIGHT + MARGIN.bottom,
  })
  const chartWidth = size?.width ?? FALLBACK_SIZE.width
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

  const plotWidth = chartWidth - LABEL_WIDTH - MARGIN.right
  const height = MARGIN.top + dimensions.length * ROW_HEIGHT + MARGIN.bottom
  const xFor = (z: number) => LABEL_WIDTH + ((z + AXIS_LIMIT) / (2 * AXIS_LIMIT)) * plotWidth

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <p className="text-xs text-gray-500 mb-2">
        Columns standardized to a common axis (0 is the column mean, 1 is one standard deviation).
      </p>
      <div ref={roomRef} {...roomProps}>
        {size && (
          <svg width={chartWidth} height={height} {...plotSurfaceProps(theme)} role="img" aria-label="Box plot of selected columns">
            {columns.map(({ column, z }, i) => {
              const summary = boxSummary(z)
              const y = MARGIN.top + i * ROW_HEIGHT + ROW_HEIGHT / 2
              const brushedValues = z.filter((_, row) => brushed.has(row)).filter(Number.isFinite)
              if (summary === null) {
                return (
                  <text key={column} x={0} y={y + 4} fontSize={theme.fonts.label} fill={theme.colours.textMuted}>
                    {column} (no values)
                  </text>
                )
              }
              const boxTop = y - 7
              return (
                <g key={column}>
                  <text x={0} y={y + 4} fontSize={theme.fonts.label} fill={theme.colours.text}>
                    {column}
                  </text>
                  <line x1={xFor(summary.whiskerLow)} x2={xFor(summary.whiskerHigh)} y1={y} y2={y} stroke={theme.colours.curve} />
                  <rect
                    x={xFor(summary.q1)}
                    y={boxTop}
                    width={Math.max(1, xFor(summary.q3) - xFor(summary.q1))}
                    height={14}
                    fill={theme.colours.areaFill}
                    stroke={theme.colours.curve}
                  />
                  <line x1={xFor(summary.median)} x2={xFor(summary.median)} y1={boxTop} y2={boxTop + 14} stroke={theme.colours.curve} strokeWidth={2} />
                  {summary.outliers.map((value, j) => (
                    <circle key={j} cx={xFor(value)} cy={y} r={2.5} fill={theme.colours.outlier} />
                  ))}
                  {brushedValues.map((value, j) => (
                    <line
                      key={`b${j}`}
                      x1={xFor(value)}
                      x2={xFor(value)}
                      y1={y + 9}
                      y2={y + 15}
                      stroke={theme.colours.brushed}
                      strokeWidth={1.5}
                    />
                  ))}
                </g>
              )
            })}
            <line
              x1={LABEL_WIDTH}
              x2={chartWidth - MARGIN.right}
              y1={height - MARGIN.bottom}
              y2={height - MARGIN.bottom}
              stroke={theme.colours.axisLine}
            />
            <text x={LABEL_WIDTH} y={height - 8} fontSize={theme.fonts.label} fill={theme.colours.textMuted}>
              −{AXIS_LIMIT} SD
            </text>
            <text x={chartWidth - MARGIN.right} y={height - 8} fontSize={theme.fonts.label} fill={theme.colours.textMuted} textAnchor="end">
              +{AXIS_LIMIT} SD
            </text>
          </svg>
        )}
      </div>
    </div>
  )
}
