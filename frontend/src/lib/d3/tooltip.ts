/**
 * D3 Tooltip Utilities
 *
 * Provides tooltip functionality for D3 visualizations.
 * Returns tooltip state (data, position, visible) that can be used
 * with the React Tooltip component.
 */

import * as d3 from 'd3'
import { markerPosition } from '../glyph'

export interface TooltipState {
  visible: boolean
  data: Record<string, string | number> | null
  position: { x: number; y: number }
  index?: number
}

/** A full tooltip state, or an updater that derives the next state from the previous one */
export type TooltipUpdate = TooltipState | ((prev: TooltipState) => TooltipState)

const HIDDEN_TOOLTIP_STATE: TooltipState = {
  visible: false,
  data: null,
  position: { x: 0, y: 0 },
}

export interface TooltipConfig<T> {
  /**
   * Function to extract tooltip data from a data point
   */
  getData: (d: T) => Record<string, string | number>

  /**
   * Optional function to get the index of a data point
   */
  getIndex?: (d: T) => number

  /**
   * Optional offset from mouse position (default: { x: 10, y: 10 })
   */
  offset?: { x: number; y: number }
}

/**
 * Attach tooltip event handlers to a D3 selection
 *
 * @param selection - D3 selection to attach handlers to
 * @param config - Tooltip configuration
 * @param onStateChange - Callback when tooltip state changes
 * @returns Cleanup function to remove event handlers
 */
export function attachTooltip<T>(
  selection: d3.Selection<SVGElement, T, any, any>,
  config: TooltipConfig<T>,
  onStateChange: (update: TooltipUpdate) => void
): () => void {
  const offset = config.offset || { x: 10, y: 10 }

  // Mouse over: show tooltip
  const handleMouseOver = (event: MouseEvent, d: T) => {
    const data = config.getData(d)
    const index = config.getIndex ? config.getIndex(d) : undefined

    onStateChange({
      visible: true,
      data,
      position: {
        x: event.clientX + offset.x,
        y: event.clientY + offset.y,
      },
      index,
    })
  }

  // Mouse move: update tooltip position
  const handleMouseMove = (event: MouseEvent) => {
    onStateChange((prevState) => ({
      ...prevState,
      position: {
        x: event.clientX + offset.x,
        y: event.clientY + offset.y,
      },
    }))
  }

  // Mouse out: hide tooltip
  const handleMouseOut = () => {
    onStateChange({
      visible: false,
      data: null,
      position: { x: 0, y: 0 },
    })
  }

  // Attach event handlers
  selection
    .on('mouseover', handleMouseOver)
    .on('mousemove', handleMouseMove)
    .on('mouseout', handleMouseOut)

  // Return cleanup function
  return () => {
    selection.on('mouseover', null).on('mousemove', null).on('mouseout', null)
  }
}

/** Default distance in pixels within which the cursor counts as hovering a point */
const DEFAULT_HIT_RADIUS = 8

/**
 * Attach hover tooltips to points that sit under a d3 brush.
 *
 * d3.brush layers a transparent overlay above the points, so the points never
 * receive pointer events. This listens on the overlay instead and hit-tests the
 * nearest point, so hovering and brushing both work in the same plot.
 *
 * @param overlay - Element that receives pointer events (the brush overlay)
 * @param points - Data-bound circles drawn inside `origin`
 * @param origin - Element whose coordinate system the circles' cx/cy use
 * @param config - Tooltip configuration
 * @param onStateChange - Callback when tooltip state changes
 * @param hitRadius - Max distance in pixels to count as hovering a point
 * @returns Cleanup function to remove event handlers
 */
export function attachNearestPointTooltip<T>(
  overlay: d3.Selection<any, unknown, any, any>,
  points: d3.Selection<any, T, any, any>,
  origin: Element,
  config: TooltipConfig<T>,
  onStateChange: (update: TooltipUpdate) => void,
  hitRadius = DEFAULT_HIT_RADIUS
): () => void {
  const offset = config.offset || { x: 10, y: 10 }

  const findNearestPoint = (event: MouseEvent): T | null => {
    const [mouseX, mouseY] = d3.pointer(event, origin)
    let nearest: T | null = null
    let nearestDistance = hitRadius

    for (const node of points.nodes()) {
      const distance = Math.hypot(
        markerPosition(node)[0] - mouseX,
        markerPosition(node)[1] - mouseY
      )
      if (distance <= nearestDistance) {
        nearestDistance = distance
        nearest = d3.select<Element, T>(node).datum()
      }
    }

    return nearest
  }

  const handleMouseMove = (event: MouseEvent) => {
    const hit = findNearestPoint(event)

    if (hit === null) {
      onStateChange({ visible: false, data: null, position: { x: 0, y: 0 } })
      return
    }

    onStateChange({
      visible: true,
      data: config.getData(hit),
      position: {
        x: event.clientX + offset.x,
        y: event.clientY + offset.y,
      },
      index: config.getIndex ? config.getIndex(hit) : undefined,
    })
  }

  const handleMouseLeave = () => {
    onStateChange({ visible: false, data: null, position: { x: 0, y: 0 } })
  }

  overlay.on('mousemove', handleMouseMove).on('mouseleave', handleMouseLeave)

  return () => {
    overlay.on('mousemove', null).on('mouseleave', null)
  }
}

/** A data row and the position it is drawn at, in the origin's coordinate space */
export interface PlacedDatum<T> {
  datum: T
  x: number
  y: number
}

/**
 * Attach hover tooltips to points known only by their positions (e.g. WebGL points, which
 * have no DOM nodes). Same behaviour as attachNearestPointTooltip.
 *
 * @param overlay - Element that receives pointer events (the brush overlay)
 * @param entries - Data rows with their positions in `origin`'s coordinate space
 * @param origin - Element whose coordinate system the positions use
 * @param config - Tooltip configuration
 * @param onStateChange - Callback when tooltip state changes
 * @param hitRadius - Max distance in pixels to count as hovering a point
 * @returns Cleanup function to remove event handlers
 */
export function attachNearestPositionTooltip<T>(
  overlay: d3.Selection<any, unknown, any, any>,
  entries: readonly PlacedDatum<T>[],
  origin: Element,
  config: TooltipConfig<T>,
  onStateChange: (update: TooltipUpdate) => void,
  hitRadius = DEFAULT_HIT_RADIUS
): () => void {
  const offset = config.offset || { x: 10, y: 10 }

  const findNearestPoint = (event: MouseEvent): T | null => {
    const [mouseX, mouseY] = d3.pointer(event, origin)
    let nearest: T | null = null
    let nearestDistance = hitRadius

    for (const entry of entries) {
      const distance = Math.hypot(entry.x - mouseX, entry.y - mouseY)
      if (distance <= nearestDistance) {
        nearestDistance = distance
        nearest = entry.datum
      }
    }

    return nearest
  }

  const handleMouseMove = (event: MouseEvent) => {
    const hit = findNearestPoint(event)

    if (hit === null) {
      onStateChange({ visible: false, data: null, position: { x: 0, y: 0 } })
      return
    }

    onStateChange({
      visible: true,
      data: config.getData(hit),
      position: {
        x: event.clientX + offset.x,
        y: event.clientY + offset.y,
      },
      index: config.getIndex ? config.getIndex(hit) : undefined,
    })
  }

  const handleMouseLeave = () => {
    onStateChange({ visible: false, data: null, position: { x: 0, y: 0 } })
  }

  overlay.on('mousemove', handleMouseMove).on('mouseleave', handleMouseLeave)

  return () => {
    overlay.on('mousemove', null).on('mouseleave', null)
  }
}

/** A drawn polyline and the data row it belongs to, in the origin's coordinate space */
export interface HoverLine<T> {
  datum: T
  points: ReadonlyArray<[number, number]>
}

/** Shortest distance from a point to the segment from (ax, ay) to (bx, by) */
function distanceToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax
  const dy = by - ay
  const lengthSquared = dx * dx + dy * dy
  const t =
    lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

/** Shortest distance from a point to any segment of a polyline */
function distanceToPolyline(
  px: number,
  py: number,
  points: ReadonlyArray<[number, number]>
): number {
  let shortest = Infinity
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1]
    const [bx, by] = points[i]
    shortest = Math.min(shortest, distanceToSegment(px, py, ax, ay, bx, by))
  }
  return shortest
}

/**
 * Attach hover tooltips to polylines (e.g. parallel coordinate lines).
 *
 * Mouse events from child elements bubble up, so this listens on the container
 * that holds the lines. Brush overlays on top of the lines still forward hover.
 * The line closest to the cursor within `hitRadius` pixels is reported.
 *
 * @param hoverTarget - Container that receives bubbled mouse events
 * @param origin - Element whose coordinate system the line points use
 * @param lines - Polylines to hit-test, with their data rows
 * @param config - Tooltip configuration
 * @param onStateChange - Callback when tooltip state changes
 * @param hitRadius - Max distance in pixels to count as hovering a line
 * @returns Cleanup function to remove event handlers
 */
export function attachNearestLineTooltip<T>(
  hoverTarget: d3.Selection<any, any, any, any>,
  origin: Element,
  lines: ReadonlyArray<HoverLine<T>>,
  config: TooltipConfig<T>,
  onStateChange: (update: TooltipUpdate) => void,
  hitRadius = DEFAULT_HIT_RADIUS
): () => void {
  const offset = config.offset || { x: 10, y: 10 }

  const findNearestLine = (event: MouseEvent): T | null => {
    const [mouseX, mouseY] = d3.pointer(event, origin)
    let nearest: T | null = null
    let nearestDistance = hitRadius

    for (const line of lines) {
      const distance = distanceToPolyline(mouseX, mouseY, line.points)
      if (distance <= nearestDistance) {
        nearestDistance = distance
        nearest = line.datum
      }
    }

    return nearest
  }

  const handleMouseMove = (event: MouseEvent) => {
    const hit = findNearestLine(event)

    if (hit === null) {
      onStateChange({ visible: false, data: null, position: { x: 0, y: 0 } })
      return
    }

    onStateChange({
      visible: true,
      data: config.getData(hit),
      position: {
        x: event.clientX + offset.x,
        y: event.clientY + offset.y,
      },
      index: config.getIndex ? config.getIndex(hit) : undefined,
    })
  }

  const handleMouseLeave = () => {
    onStateChange({ visible: false, data: null, position: { x: 0, y: 0 } })
  }

  hoverTarget.on('mousemove', handleMouseMove).on('mouseleave', handleMouseLeave)

  return () => {
    hoverTarget.on('mousemove', null).on('mouseleave', null)
  }
}

/**
 * Create a tooltip state updater that batches updates
 *
 * Useful for avoiding excessive re-renders when tooltip moves
 *
 * @param setState - React setState function
 * @param debounceMs - Milliseconds to debounce position updates (default: 16ms ~= 60fps)
 * @returns State update function
 */
export function createTooltipUpdater(
  setState: (state: TooltipState) => void,
  debounceMs = 16
): (update: TooltipUpdate) => void {
  let timeoutId: number | null = null
  let lastVisibilityState: boolean | null = null
  let latestState: TooltipState = HIDDEN_TOOLTIP_STATE

  const emit = (state: TooltipState): void => {
    latestState = state
    setState(state)
  }

  return (update) => {
    // Resolve updater functions against the last state we emitted
    const state = typeof update === 'function' ? update(latestState) : update

    // Immediate update for visibility changes (show/hide)
    if (lastVisibilityState !== state.visible) {
      lastVisibilityState = state.visible
      if (timeoutId !== null) {
        clearTimeout(timeoutId)
        timeoutId = null
      }
      emit(state)
      return
    }

    // Debounce position-only updates
    if (timeoutId !== null) {
      clearTimeout(timeoutId)
    }

    timeoutId = window.setTimeout(() => {
      emit(state)
      timeoutId = null
    }, debounceMs)
  }
}
