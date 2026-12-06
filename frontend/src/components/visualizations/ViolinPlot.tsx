/**
 * ViolinPlot
 *
 * One violin per column: a density shape mirrored above and below a centre line, with the
 * box (middle half of the values) and median drawn inside. Each column is standardized
 * (mean 0, spread 1) so all the violins share one axis, and each shape is scaled to its own
 * peak so its outline is easy to read. Brushed rows from any plot appear as amber ticks.
 */

import { useMemo } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useFullRows } from '../../hooks/useFullRows'
import { useEmbeddingBrush } from '../../hooks/useEmbeddingBrush'
import { boxSummary, standardize } from '../../lib/boxStats'
import { kernelDensity, silvermanBandwidth } from '../../lib/density'
import { useTheme } from '../../hooks/useTheme'
import { plotSurfaceProps } from '../../lib/theme'
import { usePlotSize } from '../../hooks/usePlotSize'

/** Size before the panel is measured, and in unit tests */
const FALLBACK_SIZE = { width: 480, height: 240 }
const ROW_HEIGHT = 40
const LABEL_WIDTH = 90
const MARGIN = { top: 8, right: 16, bottom: 26 }
/** Half the height of the tallest violin, in pixels */
const HALF_HEIGHT = 14
/** The axis runs this far either side of zero, in standard deviations */
const AXIS_LIMIT = 4

interface ViolinPlotProps {
  dimensions: string[]
}

export function ViolinPlot({ dimensions }: ViolinPlotProps) {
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
        const z = standardize(values)
        return { column, z, curve: kernelDensity(z, silvermanBandwidth(z)) }
      }),
    [rows, dimensions]
  )
  const brushed = useMemo(() => new Set(brushedPointIds), [brushedPointIds])

  if (dimensions.length === 0) {
    return <p className="text-sm text-gray-600">Select at least one numeric column for the violin plot.</p>
  }

  const plotWidth = chartWidth - LABEL_WIDTH - MARGIN.right
  const height = MARGIN.top + dimensions.length * ROW_HEIGHT + MARGIN.bottom
  const xFor = (z: number) => LABEL_WIDTH + ((z + AXIS_LIMIT) / (2 * AXIS_LIMIT)) * plotWidth

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <p className="text-xs text-gray-500 mb-2">
        Columns standardized to a common axis (0 is the column mean, 1 is one standard deviation). Each shape is scaled to its own peak.
      </p>
      <div ref={roomRef} {...roomProps}>
        {size && (
          <svg width={chartWidth} height={height} {...plotSurfaceProps(theme)} role="img" aria-label="Violin plot of selected columns">
            {columns.map(({ column, z, curve }, i) => {
              const summary = boxSummary(z)
              const y = MARGIN.top + i * ROW_HEIGHT + ROW_HEIGHT / 2
              const brushedValues = z.filter((_, row) => brushed.has(row)).filter(Number.isFinite)
              if (summary === null || curve.length === 0) {
                return (
                  <text key={column} x={0} y={y + 4} fontSize={theme.fonts.label} fill={theme.colours.textMuted}>
                    {column} (no values)
                  </text>
                )
              }
              const peak = Math.max(...curve.map((point) => point.density))
              const heightFor = (density: number) => (HALF_HEIGHT * density) / peak
              const top = curve.map((point) => `${xFor(point.x).toFixed(1)},${(y - heightFor(point.density)).toFixed(1)}`)
              const bottom = [...curve]
                .reverse()
                .map((point) => `${xFor(point.x).toFixed(1)},${(y + heightFor(point.density)).toFixed(1)}`)
              const outline = `M${top.join(' L')} L${bottom.join(' L')} Z`

              return (
                <g key={column}>
                  <text x={0} y={y + 4} fontSize={theme.fonts.label} fill={theme.colours.text}>
                    {column}
                  </text>
                  <path d={outline} fill={theme.colours.areaFill} stroke={theme.colours.curve} strokeWidth={1} />
                  <rect
                    x={xFor(summary.q1)}
                    y={y - 3}
                    width={Math.max(1, xFor(summary.q3) - xFor(summary.q1))}
                    height={6}
                    fill={theme.colours.curve}
                  />
                  <circle cx={xFor(summary.median)} cy={y} r={2.5} fill="white" />
                  {brushedValues.map((value, j) => (
                    <line
                      key={`b${j}`}
                      x1={xFor(value)}
                      x2={xFor(value)}
                      y1={y + HALF_HEIGHT + 2}
                      y2={y + HALF_HEIGHT + 8}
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
