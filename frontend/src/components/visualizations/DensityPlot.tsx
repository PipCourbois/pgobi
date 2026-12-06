/**
 * DensityPlot
 *
 * A smoothed curve of one numeric column (kernel density estimate). Brushed rows from
 * any plot appear as amber ticks along the bottom, so brushing elsewhere shows here.
 */

import { useMemo } from 'react'
import { useDatasetStore } from '../../stores/datasetStore'
import { useFullRows } from '../../hooks/useFullRows'
import { useEmbeddingBrush } from '../../hooks/useEmbeddingBrush'
import {
  DEFAULT_BANDWIDTH_FACTOR,
  MAX_BANDWIDTH_FACTOR,
  MIN_BANDWIDTH_FACTOR,
  kernelDensity,
  silvermanBandwidth,
} from '../../lib/density'
import { rowsInRange } from '../../lib/rangeBrush'
import { RangeBrush } from './RangeBrush'
import { useTheme } from '../../hooks/useTheme'
import { plotSurfaceProps } from '../../lib/theme'

const WIDTH = 480
const HEIGHT = 240
const MARGIN = { top: 12, right: 12, bottom: 28, left: 40 }
const RUG_HEIGHT = 8

interface DensityPlotProps {
  column: string | null
  bandwidthFactor: number
  numericColumns: string[]
  onColumnChange: (column: string) => void
  onBandwidthFactorChange: (factor: number) => void
}

export function DensityPlot({
  column,
  bandwidthFactor,
  numericColumns,
  onColumnChange,
  onBandwidthFactorChange,
}: DensityPlotProps) {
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
  const curve = useMemo(
    () => kernelDensity(values, silvermanBandwidth(values) * bandwidthFactor),
    [values, bandwidthFactor]
  )
  const brushed = useMemo(() => new Set(brushedPointIds), [brushedPointIds])

  if (column === null) {
    return <p className="text-sm text-gray-600">Dataset has no numeric columns to plot.</p>
  }

  const plotWidth = WIDTH - MARGIN.left - MARGIN.right
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom
  const xMin = curve[0]?.x ?? 0
  const xMax = curve[curve.length - 1]?.x ?? 1
  const yMax = Math.max(1e-12, ...curve.map((point) => point.density))
  const xFor = (x: number) => ((x - xMin) / Math.max(1e-12, xMax - xMin)) * plotWidth
  const yFor = (density: number) => plotHeight - (density / yMax) * plotHeight

  const linePath = curve
    .map((point, i) => `${i === 0 ? 'M' : 'L'}${xFor(point.x).toFixed(1)},${yFor(point.density).toFixed(1)}`)
    .join(' ')
  const areaPath = curve.length === 0 ? '' : `${linePath} L${plotWidth},${plotHeight} L0,${plotHeight} Z`
  const brushedValues = values.filter((_, row) => brushed.has(row)).filter(Number.isFinite)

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
          Bandwidth
          <input
            type="range"
            min={MIN_BANDWIDTH_FACTOR}
            max={MAX_BANDWIDTH_FACTOR}
            step={0.05}
            value={bandwidthFactor}
            onChange={(event) => onBandwidthFactorChange(Number(event.target.value))}
          />
          <span className="tabular-nums w-12">{bandwidthFactor.toFixed(2)}×</span>
        </label>
        {bandwidthFactor !== DEFAULT_BANDWIDTH_FACTOR && (
          <button
            type="button"
            onClick={() => onBandwidthFactorChange(DEFAULT_BANDWIDTH_FACTOR)}
            className="text-xs text-blue-600 hover:text-blue-700"
          >
            Reset bandwidth
          </button>
        )}
      </div>
      <svg width={WIDTH} height={HEIGHT} {...plotSurfaceProps(theme)} role="img" aria-label={`Density of ${column}`}>
        <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
          {curve.length > 0 && (
            <>
              <path d={areaPath} fill={theme.colours.areaFill} />
              <path d={linePath} fill="none" stroke={theme.colours.curve} strokeWidth={1.5} />
            </>
          )}
          {brushedValues.map((value, i) => (
            <line
              key={i}
              x1={xFor(value)}
              x2={xFor(value)}
              y1={plotHeight - RUG_HEIGHT}
              y2={plotHeight}
              stroke={theme.colours.brushed}
              strokeWidth={1.5}
            />
          ))}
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
        </g>
      </svg>
    </div>
  )
}
