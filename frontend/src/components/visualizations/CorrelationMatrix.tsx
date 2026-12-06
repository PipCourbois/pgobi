/**
 * CorrelationMatrix
 *
 * A heatmap of the Pearson correlation between every pair of columns: red for positive,
 * blue for negative, white for none. Click a cell to see that pair as a scatterplot below.
 * The columns can be sorted by how strongly they correlate with anything else, and the
 * whole table can be exported as CSV.
 */

import { useMemo, useState } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useFullRows } from '../../hooks/useFullRows'
import { correlationColour, correlationCsv, correlationMatrix, meetsThreshold, orderByStrength } from '../../lib/correlationMatrix'
import { Scatterplot } from './Scatterplot'
import { useTheme } from '../../hooks/useTheme'
import { plotSurfaceProps } from '../../lib/theme'
import { usePlotSize } from '../../hooks/usePlotSize'
import { MATRIX_CELL_WITH_VALUE, matrixCellSize } from '../../lib/plotSize'

/** Width before the panel is measured, and in unit tests (eight 40px cells after the labels) */
const FALLBACK_SIZE = { width: 430, height: 430 }

const LABEL_HEIGHT = 110
const LABEL_WIDTH = 110
/** Size of the scatterplot shown for a clicked pair */
const PAIR_SIZE = { width: 480, height: 340 }

interface CorrelationMatrixProps {
  dimensions: string[]
}

export function CorrelationMatrix({ dimensions }: CorrelationMatrixProps) {
  const theme = useTheme()
  // Only the width is used: the matrix is square, and the panel scrolls when it is taller than the room
  const { roomRef, size: room } = usePlotSize(FALLBACK_SIZE)
  const roomWidth = room?.width ?? FALLBACK_SIZE.width
  const preview = useDatasetStore((state) => state.preview)
  const fullRows = useFullRows()
  const [sortByStrength, setSortByStrength] = useState(false)
  // Cells weaker than this are greyed out; 0 shows everything
  const [threshold, setThreshold] = useState(0)
  const [pair, setPair] = useState<{ row: number; column: number } | null>(null)

  const rows = useMemo(
    () => fullRows ?? (preview ? [...preview.head, ...preview.tail] : []),
    [fullRows, preview]
  )
  const columns = useMemo(
    () =>
      dimensions.map((column) =>
        rows.map((row) => {
          const raw = row[column]
          return typeof raw === 'number' ? raw : Number.NaN
        })
      ),
    [rows, dimensions]
  )
  const matrix = useMemo(() => correlationMatrix(columns), [columns])
  const order = useMemo(
    () => (sortByStrength ? orderByStrength(matrix) : dimensions.map((_, i) => i)),
    [sortByStrength, matrix, dimensions]
  )

  if (dimensions.length < 2) {
    return <p className="text-sm text-gray-600">Select at least two numeric columns for the correlation matrix.</p>
  }

  const cell = matrixCellSize(roomWidth, order.length, LABEL_WIDTH)
  const size = order.length * cell
  const showValues = cell >= MATRIX_CELL_WITH_VALUE
  const exportCsv = () => {
    const names = order.map((i) => dimensions[i])
    const ordered = order.map((i) => order.map((j) => matrix[i][j]))
    const blob = new Blob([correlationCsv(names, ordered)], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'pgobi-correlations.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const pairRow = pair ? order[pair.row] : null
  const pairColumn = pair ? order[pair.column] : null

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-2 text-sm">
        <button
          type="button"
          onClick={() => setSortByStrength((on) => !on)}
          aria-pressed={sortByStrength}
          className={`px-3 py-1 border border-gray-300 rounded ${sortByStrength ? 'bg-gray-200' : 'hover:bg-gray-100'}`}
        >
          Sort by strength
        </button>
        <button type="button" onClick={exportCsv} className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-100">
          Export CSV
        </button>
        <label className="flex items-center gap-2">
          |r| at least
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={threshold}
            onChange={(event) => setThreshold(Number(event.target.value))}
          />
          <span className="tabular-nums w-10">{threshold.toFixed(2)}</span>
        </label>
        <span className="text-xs text-gray-500">Click a cell to plot that pair. Red is positive, blue is negative.</span>
      </div>
      <div ref={roomRef} className="w-full">
        <svg width={LABEL_WIDTH + size} height={LABEL_HEIGHT + size} role="img" aria-label="Correlation matrix" {...plotSurfaceProps(theme)}>
          <g transform={`translate(${LABEL_WIDTH},${LABEL_HEIGHT})`}>
            {order.map((colIndex, c) => (
              <text
                key={`top-${colIndex}`}
                transform={`translate(${c * cell + cell / 2},-6) rotate(-45)`}
                fontSize={theme.fonts.label}
                fill={theme.colours.text}
              >
                {dimensions[colIndex]}
              </text>
            ))}
            {order.map((rowIndex, r) => (
              <g key={`row-${rowIndex}`}>
                <text x={-6} y={r * cell + cell / 2 + 4} fontSize={theme.fonts.label} fill={theme.colours.text} textAnchor="end">
                  {dimensions[rowIndex]}
                </text>
                {order.map((colIndex, c) => {
                  const value = matrix[rowIndex][colIndex]
                  const selected = pair !== null && pair.row === r && pair.column === c
                  const shown = r === c || meetsThreshold(value, threshold)
                  return (
                    <g
                      key={`${r}-${c}`}
                      onClick={() => setPair(selected ? null : { row: r, column: c })}
                      style={{ cursor: r === c ? 'default' : 'pointer' }}
                    >
                      <rect
                        x={c * cell}
                        y={r * cell}
                        width={cell}
                        height={cell}
                        fill={shown ? correlationColour(value, theme) : theme.colours.emptyCell}
                        stroke={selected ? theme.colours.textStrong : theme.colours.background}
                        strokeWidth={selected ? 2 : 1}
                      />
                      <title>{`${dimensions[rowIndex]} and ${dimensions[colIndex]}: r = ${value.toFixed(2)}`}</title>
                      <text
                        x={c * cell + cell / 2}
                        y={r * cell + cell / 2 + 4}
                        fontSize={theme.fonts.small}
                        textAnchor="middle"
                        fill={theme.colours.textStrong}
                      >
                        {shown && showValues ? value.toFixed(2) : ''}
                      </text>
                    </g>
                  )
                })}
              </g>
            ))}
          </g>
        </svg>
      </div>
      {pair !== null && pairRow !== null && pairColumn !== null && pairRow !== pairColumn && (
        <div className="mt-3">
          <p className="text-sm font-medium text-gray-700 mb-1">
            {dimensions[pairColumn]} against {dimensions[pairRow]}: r = {matrix[pairRow][pairColumn].toFixed(3)}
          </p>
          <Scatterplot xAxis={dimensions[pairColumn]} yAxis={dimensions[pairRow]} fixedSize={PAIR_SIZE} />
        </div>
      )}
    </div>
  )
}
