/**
 * IndexHistory
 *
 * A small line chart of the guided tour's index value over recent time, so the user can
 * see whether the tour is climbing, levelling off, or wandering.
 */

import { useTheme } from '../../hooks/useTheme'
import { plotSurfaceProps } from '../../lib/theme'

interface IndexHistoryProps {
  values: number[]
}

/** Drawing width; the chart is stretched to the width of its panel */
const WIDTH = 500
const HEIGHT = 120
const PADDING = 6

export function IndexHistory({ values }: IndexHistoryProps) {
  const theme = useTheme()
  if (values.length < 2) {
    return <p className="text-xs text-gray-500">The index history appears as the tour runs.</p>
  }

  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1

  const x = (i: number) => PADDING + (i / (values.length - 1)) * (WIDTH - 2 * PADDING)
  const y = (value: number) => HEIGHT - PADDING - ((value - min) / span) * (HEIGHT - 2 * PADDING)
  const path = values
    .map((value, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(value).toFixed(1)}`)
    .join(' ')

  return (
    <svg
      width="100%"
      height={HEIGHT}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      role="img"
      aria-label="Index value over time"
      {...plotSurfaceProps(theme, { className: 'bg-white border border-gray-200 rounded' })}
    >
      <path d={path} fill="none" stroke={theme.colours.curve} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
