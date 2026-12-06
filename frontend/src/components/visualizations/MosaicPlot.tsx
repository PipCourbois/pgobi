/**
 * MosaicPlot
 *
 * Shows how two text columns relate. Each column is one category of the first column, as
 * wide as its share of the rows; inside it, the rows are stacked by the second column's
 * categories, each in its own colour. Rows missing either value are left out.
 */

import { useMemo } from 'react'
import { usePlotRows } from '../../hooks/usePlotRows'
import { categoriesOf, crossCounts } from '../../lib/categorical'
import { mosaicRects } from '../../lib/mosaic'
import { categoricalScale, plotSurfaceProps } from '../../lib/theme'
import { usePlotSize } from '../../hooks/usePlotSize'
import { useTheme } from '../../hooks/useTheme'

/** Size before the panel is measured, and in unit tests */
const FALLBACK_SIZE = { width: 480, height: 300 }
const MARGIN = { top: 12, right: 12, bottom: 56, left: 12 }

interface MosaicPlotProps {
  columnA: string | null
  columnB: string | null
  categoricalColumns: string[]
  onColumnAChange: (column: string) => void
  onColumnBChange: (column: string) => void
}

function textValues(rows: Record<string, unknown>[], column: string): (string | null)[] {
  return rows.map((row) => (typeof row[column] === 'string' ? (row[column] as string) : null))
}

function ColumnPicker({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: string[]
  onChange: (column: string) => void
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="border border-gray-300 rounded px-2 py-1"
      >
        {options.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}

export function MosaicPlot({
  columnA,
  columnB,
  categoricalColumns,
  onColumnAChange,
  onColumnBChange,
}: MosaicPlotProps) {
  const theme = useTheme()
  const rows = usePlotRows()
  const { roomRef, roomProps, size } = usePlotSize(FALLBACK_SIZE)
  const chartWidth = size?.width ?? FALLBACK_SIZE.width
  const chartHeight = size?.height ?? FALLBACK_SIZE.height

  const layout = useMemo(() => {
    if (!columnA || !columnB) return null
    const valuesA = textValues(rows, columnA)
    const valuesB = textValues(rows, columnB)
    const categoriesA = categoriesOf(valuesA)
    const categoriesB = categoriesOf(valuesB)
    const table = crossCounts(valuesA, valuesB, categoriesA, categoriesB)
    const innerWidth = chartWidth - MARGIN.left - MARGIN.right
    const innerHeight = chartHeight - MARGIN.top - MARGIN.bottom
    return {
      categoriesA,
      categoriesB,
      table,
      rects: mosaicRects(table, innerWidth, innerHeight),
      colour: categoricalScale(theme, categoriesB),
    }
  }, [rows, columnA, columnB, theme, chartWidth, chartHeight])

  if (!columnA || !columnB) {
    return <p className="text-sm text-gray-600">This dataset needs two text columns for a mosaic plot.</p>
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="flex flex-wrap gap-4 mb-3">
        <ColumnPicker label="Columns" value={columnA} options={categoricalColumns} onChange={onColumnAChange} />
        <ColumnPicker label="Stacked by" value={columnB} options={categoricalColumns} onChange={onColumnBChange} />
      </div>

      {layout && layout.rects.length > 0 ? (
        <>
          <div ref={roomRef} {...roomProps}>
            {size && (
              <svg width={chartWidth} height={chartHeight} {...plotSurfaceProps(theme)} role="img" aria-label={`Mosaic plot of ${columnA} and ${columnB}`}>
                <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
                  {layout.rects.map((rect) => (
                    <rect
                      key={`${rect.column}-${rect.row}`}
                      x={rect.x}
                      y={rect.y}
                      width={rect.width}
                      height={rect.height}
                      fill={layout.colour(layout.categoriesB[rect.row])}
                      stroke={theme.colours.background}
                      strokeWidth={1}
                    >
                      <title>
                        {`${layout.categoriesA[rect.column]} · ${layout.categoriesB[rect.row]}: ${layout.table[rect.column][rect.row]} rows`}
                      </title>
                    </rect>
                  ))}
                </g>
              </svg>
            )}
          </div>
          <p className="text-xs text-gray-600 mt-1">Left to right: {layout.categoriesA.join(', ')}</p>
          <ul className="flex flex-wrap gap-3 text-xs mt-2">
            {layout.categoriesB.map((category) => (
              <li key={category} className="flex items-center gap-1">
                <span className="inline-block w-3 h-3 rounded-sm" style={{ background: layout.colour(category) }} />
                {category}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-sm text-gray-600">No rows have values in both columns.</p>
      )}
    </div>
  )
}
