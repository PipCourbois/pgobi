/**
 * BarChart
 *
 * How many rows fall in each category of a text column. Pick the column above the chart.
 */

import { useMemo } from 'react'
import { usePlotRows } from '../../hooks/usePlotRows'
import { categoriesOf, categoryCounts } from '../../lib/categorical'
import { useTheme } from '../../hooks/useTheme'
import { plotSurfaceProps } from '../../lib/theme'
import { usePlotSize } from '../../hooks/usePlotSize'

/** Size before the panel is measured, and in unit tests */
const FALLBACK_SIZE = { width: 480, height: 260 }
const MARGIN = { top: 16, right: 16, bottom: 56, left: 44 }

interface BarChartProps {
  column: string | null
  categoricalColumns: string[]
  onColumnChange: (column: string) => void
}

export function BarChart({ column, categoricalColumns, onColumnChange }: BarChartProps) {
  const theme = useTheme()
  const { roomRef, roomProps, size } = usePlotSize(FALLBACK_SIZE)
  const chartWidth = size?.width ?? FALLBACK_SIZE.width
  const chartHeight = size?.height ?? FALLBACK_SIZE.height
  const rows = usePlotRows()

  const values = useMemo(
    () => (column ? rows.map((row) => (typeof row[column] === 'string' ? (row[column] as string) : null)) : []),
    [rows, column]
  )
  const categories = useMemo(() => categoriesOf(values), [values])
  const counts = useMemo(() => categoryCounts(values, categories), [values, categories])

  if (!column) {
    return <p className="text-sm text-gray-600">This dataset has no text columns to count.</p>
  }

  const innerWidth = chartWidth - MARGIN.left - MARGIN.right
  const innerHeight = chartHeight - MARGIN.top - MARGIN.bottom
  const largest = Math.max(1, ...counts)
  const slot = categories.length === 0 ? 0 : innerWidth / categories.length
  const barWidth = slot * 0.7

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <label className="flex items-center gap-2 text-sm mb-3">
        Column
        <select
          value={column}
          onChange={(event) => onColumnChange(event.target.value)}
          className="border border-gray-300 rounded px-2 py-1"
        >
          {categoricalColumns.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>

      <div ref={roomRef} {...roomProps}>
        {size && (
          <svg width={chartWidth} height={chartHeight} {...plotSurfaceProps(theme)} role="img" aria-label={`Bar chart of ${column}`}>
            <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
              <line x1={0} y1={innerHeight} x2={innerWidth} y2={innerHeight} stroke={theme.colours.axisLine} />
              <line x1={0} y1={0} x2={0} y2={innerHeight} stroke={theme.colours.axisLine} />
              {categories.map((category, index) => {
                const height = (counts[index] / largest) * innerHeight
                const x = index * slot + (slot - barWidth) / 2
                return (
                  <g key={category}>
                    <rect x={x} y={innerHeight - height} width={barWidth} height={height} fill={theme.colours.categoryBar} />
                    <text x={x + barWidth / 2} y={innerHeight - height - 4} textAnchor="middle" fontSize={theme.fonts.label}>
                      {counts[index]}
                    </text>
                    <text
                      x={x + barWidth / 2}
                      y={innerHeight + 14}
                      textAnchor="end"
                      fontSize={theme.fonts.label}
                      transform={`rotate(-30 ${x + barWidth / 2} ${innerHeight + 14})`}
                    >
                      {category}
                    </text>
                  </g>
                )
              })}
            </g>
          </svg>
        )}
      </div>
    </div>
  )
}
