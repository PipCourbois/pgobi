/**
 * RangeBrush
 *
 * A horizontal drag over a 1-D plot. When the drag ends, it reports the value range it
 * covered and clears itself, the same way the 2-D brush box clears on release.
 */

import { useEffect, useRef } from 'react'
import * as d3 from 'd3'

/** Drags narrower than this many pixels are treated as clicks, not selections */
const MIN_DRAG_PIXELS = 2

interface RangeBrushProps {
  width: number
  height: number
  /** The values at the left and right edges of the plot */
  domain: [number, number]
  onRange: (low: number, high: number) => void
}

export function RangeBrush({ width, height, domain, onRange }: RangeBrushProps) {
  const groupRef = useRef<SVGGElement>(null)
  // The brush reads the latest callback without being rebuilt on every render
  const onRangeRef = useRef(onRange)
  useEffect(() => {
    onRangeRef.current = onRange
  }, [onRange])

  const [domainLow, domainHigh] = domain

  useEffect(() => {
    const group = groupRef.current
    if (!group) return

    const valueAt = d3.scaleLinear().domain([domainLow, domainHigh]).range([0, width])
    const brush = d3
      .brushX<unknown>()
      .extent([
        [0, 0],
        [width, height],
      ])
      .on('end', (event: d3.D3BrushEvent<unknown>) => {
        const selection = event.selection as [number, number] | null
        if (!selection || selection[1] - selection[0] < MIN_DRAG_PIXELS) return
        onRangeRef.current(valueAt.invert(selection[0]), valueAt.invert(selection[1]))
        // Clear the drag box; the resulting end event has no selection and is ignored above
        d3.select(group).call(brush.move, null)
      })

    const selection = d3.select(group)
    selection.call(brush)
    return () => {
      selection.on('.brush', null)
      selection.selectAll('*').remove()
    }
  }, [domainLow, domainHigh, width, height])

  return <g ref={groupRef} className="range-brush" />
}
