/**
 * The size a plot should draw at: the room left for it in its panel after its controls,
 * measured, and measured again whenever the panel is resized.
 *
 * Usage:
 *   const { roomRef, roomProps, size } = usePlotSize({ width: 800, height: 600 })
 *   return <div ref={roomRef} {...roomProps}>{size && <svg width={size.width} height={size.height} />}</div>
 */

import { useLayoutEffect, useState, type CSSProperties } from 'react'
import { fitPlotSize, FRAME, MIN_PLOT_HEIGHT, type FitOptions, type PlotSize } from '../lib/plotSize'

const CAN_MEASURE = typeof ResizeObserver !== 'undefined'

/** The room grows to fill the panel; overflow-hidden stops the plot's own size pushing it larger */
const ROOM_CLASS = 'flex-1 min-h-0 w-full overflow-hidden'

interface RoomProps {
  className: string
  /** Keeps the room at least as tall as the plot needs, so the panel scrolls instead of clipping it */
  style: CSSProperties
}

interface PlotSizeResult {
  roomRef: (element: HTMLDivElement | null) => void
  roomProps: RoomProps
  /** null until the room is first measured */
  size: PlotSize | null
}

/**
 * @param fallback size used where the room cannot be measured (no ResizeObserver, as in unit tests)
 * @param options square: draw square, at the smaller side; minHeight: height the plot needs whatever the room
 */
export function usePlotSize(fallback: PlotSize, options: FitOptions = {}): PlotSizeResult {
  const { square = false, minHeight = 0 } = options
  const [element, setElement] = useState<HTMLDivElement | null>(null)
  const [room, setRoom] = useState<PlotSize | null>(null)

  useLayoutEffect(() => {
    if (!element || !CAN_MEASURE) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setRoom((previous) =>
        previous && previous.width === width && previous.height === height ? previous : { width, height }
      )
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])

  const size = room ? fitPlotSize(room, { square, minHeight }) : CAN_MEASURE ? null : fallback
  const roomProps = { className: ROOM_CLASS, style: { minHeight: Math.max(MIN_PLOT_HEIGHT, minHeight) + FRAME } }
  return { roomRef: setElement, roomProps, size }
}
