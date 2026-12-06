/**
 * SmallMultiples
 *
 * One small histogram or density curve per column, three across. Each cell takes a drag
 * across its x axis, which brushes the rows in that range. Brushed rows show amber in
 * every cell, so brushing in one cell shows in all of them.
 */

import { useMemo } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useFullRows } from '../../hooks/useFullRows'
import { useEmbeddingBrush } from '../../hooks/useEmbeddingBrush'
import {
  DENSITY_GRID_POINTS,
  MAX_BANDWIDTH_FACTOR,
  MIN_BANDWIDTH_FACTOR,
  kernelDensity,
  silvermanBandwidth,
} from '../../lib/density'
import { histogramBins, MAX_BIN_COUNT, MIN_BIN_COUNT, type HistogramBin } from '../../lib/distribution'
import { rowsInRange } from '../../lib/rangeBrush'
import { MULTIPLE_COLUMNS_PER_ROW, type MultipleShape } from '../../lib/smallMultiples'
import { RangeBrush } from './RangeBrush'
import { useTheme } from '../../hooks/useTheme'
import { plotSurfaceProps } from '../../lib/theme'

const CELL_WIDTH = 150
const CELL_HEIGHT = 110
const CELL_MARGIN = { top: 6, right: 6, bottom: 16, left: 6 }
const PLOT_WIDTH = CELL_WIDTH - CELL_MARGIN.left - CELL_MARGIN.right
const PLOT_HEIGHT = CELL_HEIGHT - CELL_MARGIN.top - CELL_MARGIN.bottom

interface SmallMultiplesProps {
  dimensions: string[]
  shape: MultipleShape
  bins: number
  bandwidthFactor: number
  onShapeChange: (shape: MultipleShape) => void
  onBinsChange: (bins: number) => void
  onBandwidthChange: (factor: number) => void
}

interface CellProps {
  column: string
  values: number[]
  shape: MultipleShape
  bins: number
  bandwidthFactor: number
  brushed: Set<number>
  onBrush: (rows: number[]) => void
}

interface CurvePoint {
  x: number
  density: number
}

function Cell({ column, values, shape, bins, bandwidthFactor, brushed, onBrush }: CellProps) {
  const theme = useTheme()
  const histogram = useMemo(
    () => (shape === 'histogram' ? histogramBins(values, bins) : []),
    [shape, values, bins]
  )
  const curve = useMemo(
    () =>
      shape === 'density'
        ? kernelDensity(values, silvermanBandwidth(values) * bandwidthFactor, DENSITY_GRID_POINTS)
        : [],
    [shape, values, bandwidthFactor]
  )

  const isEmpty = shape === 'histogram' ? histogram.length === 0 : curve.length === 0
  if (isEmpty) {
    return <p className="text-xs text-gray-500">{column}: no values</p>
  }

  const domain: [number, number] =
    shape === 'histogram'
      ? [histogram[0].x0, histogram[histogram.length - 1].x1]
      : [curve[0].x, curve[curve.length - 1].x]
  const xFor = (x: number) => ((x - domain[0]) / Math.max(1e-12, domain[1] - domain[0])) * PLOT_WIDTH

  return (
    <div>
      <p className="text-xs font-medium text-gray-700 truncate">{column}</p>
      <svg viewBox={`0 0 ${CELL_WIDTH} ${CELL_HEIGHT}`} width="100%" {...plotSurfaceProps(theme)} role="img" aria-label={`${shape} of ${column}`}>
        <g transform={`translate(${CELL_MARGIN.left},${CELL_MARGIN.top})`}>
          {shape === 'histogram' ? (
            <HistogramBars bins={histogram} brushed={brushed} />
          ) : (
            <DensityShape curve={curve} values={values} brushed={brushed} xFor={xFor} />
          )}
          <RangeBrush
            width={PLOT_WIDTH}
            height={PLOT_HEIGHT}
            domain={domain}
            onRange={(low, high) => onBrush(rowsInRange(values, low, high))}
          />
        </g>
      </svg>
    </div>
  )
}

function HistogramBars({ bins, brushed }: { bins: HistogramBin[]; brushed: Set<number> }) {
  const theme = useTheme()
  const maxCount = Math.max(1, ...bins.map((bin) => bin.rows.length))
  const barWidth = PLOT_WIDTH / bins.length
  const heightFor = (count: number) => (PLOT_HEIGHT * count) / maxCount
  return (
    <>
      {bins.map((bin, i) => {
        const brushedCount = bin.rows.filter((row) => brushed.has(row)).length
        return (
          <g key={i}>
            <rect
              x={i * barWidth + 0.5}
              y={PLOT_HEIGHT - heightFor(bin.rows.length)}
              width={Math.max(0, barWidth - 1)}
              height={heightFor(bin.rows.length)}
              fill={theme.colours.barFill}
            />
            {brushedCount > 0 && (
              <rect
                x={i * barWidth + 0.5}
                y={PLOT_HEIGHT - heightFor(brushedCount)}
                width={Math.max(0, barWidth - 1)}
                height={heightFor(brushedCount)}
                fill={theme.colours.brushed}
              />
            )}
          </g>
        )
      })}
      <line x1={0} y1={PLOT_HEIGHT} x2={PLOT_WIDTH} y2={PLOT_HEIGHT} stroke={theme.colours.axisLine} />
    </>
  )
}

function DensityShape({
  curve,
  values,
  brushed,
  xFor,
}: {
  curve: CurvePoint[]
  values: number[]
  brushed: Set<number>
  xFor: (x: number) => number
}) {
  const theme = useTheme()
  const peak = Math.max(1e-12, ...curve.map((point) => point.density))
  const yFor = (density: number) => PLOT_HEIGHT - (density / peak) * PLOT_HEIGHT
  const line = curve
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${xFor(p.x).toFixed(1)},${yFor(p.density).toFixed(1)}`)
    .join(' ')
  const area = `${line} L${PLOT_WIDTH},${PLOT_HEIGHT} L0,${PLOT_HEIGHT} Z`
  const brushedValues = values.filter((_, row) => brushed.has(row)).filter(Number.isFinite)
  return (
    <>
      <path d={area} fill={theme.colours.areaFill} />
      <path d={line} fill="none" stroke={theme.colours.curve} strokeWidth={1.2} />
      {brushedValues.map((value, i) => (
        <line
          key={i}
          x1={xFor(value)}
          x2={xFor(value)}
          y1={PLOT_HEIGHT - 6}
          y2={PLOT_HEIGHT}
          stroke={theme.colours.brushed}
          strokeWidth={1.2}
        />
      ))}
      <line x1={0} y1={PLOT_HEIGHT} x2={PLOT_WIDTH} y2={PLOT_HEIGHT} stroke={theme.colours.axisLine} />
    </>
  )
}

export function SmallMultiples({
  dimensions,
  shape,
  bins,
  bandwidthFactor,
  onShapeChange,
  onBinsChange,
  onBandwidthChange,
}: SmallMultiplesProps) {
  const preview = useDatasetStore((state) => state.preview)
  const fullRows = useFullRows()
  const { brushedPointIds, handleBrushEnd } = useEmbeddingBrush()

  const rows = useMemo(
    () => fullRows ?? (preview ? [...preview.head, ...preview.tail] : []),
    [fullRows, preview]
  )
  const columns = useMemo(
    () =>
      dimensions.map((column) => ({
        column,
        values: rows.map((row) => {
          const raw = row[column]
          return typeof raw === 'number' ? raw : Number.NaN
        }),
      })),
    [rows, dimensions]
  )
  const brushed = useMemo(() => new Set(brushedPointIds), [brushedPointIds])

  if (dimensions.length === 0) {
    return <p className="text-sm text-gray-600">Select at least one numeric column.</p>
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-3 text-sm">
        <div className="flex items-center gap-1" role="group" aria-label="Cell shape">
          {(['histogram', 'density'] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={shape === option}
              onClick={() => onShapeChange(option)}
              className={`px-3 py-1 border border-gray-300 rounded ${shape === option ? 'bg-gray-200' : 'hover:bg-gray-100'}`}
            >
              {option === 'histogram' ? 'Histogram' : 'Density'}
            </button>
          ))}
        </div>
        {shape === 'histogram' ? (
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
        ) : (
          <label className="flex items-center gap-2">
            Bandwidth
            <input
              type="range"
              min={MIN_BANDWIDTH_FACTOR}
              max={MAX_BANDWIDTH_FACTOR}
              step={0.05}
              value={bandwidthFactor}
              onChange={(event) => onBandwidthChange(Number(event.target.value))}
            />
            <span className="tabular-nums w-12">{bandwidthFactor.toFixed(2)}×</span>
          </label>
        )}
      </div>
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${MULTIPLE_COLUMNS_PER_ROW}, minmax(0, 1fr))` }}>
        {columns.map(({ column, values }) => (
          <Cell
            key={column}
            column={column}
            values={values}
            shape={shape}
            bins={bins}
            bandwidthFactor={bandwidthFactor}
            brushed={brushed}
            onBrush={handleBrushEnd}
          />
        ))}
      </div>
    </div>
  )
}
