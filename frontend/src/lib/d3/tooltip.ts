/**
 * D3 Tooltip Utilities
 *
 * Provides tooltip functionality for D3 visualizations.
 * Returns tooltip state (data, position, visible) that can be used
 * with the React Tooltip component.
 */

import * as d3 from 'd3'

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
        Number(node.getAttribute('cx')) - mouseX,
        Number(node.getAttribute('cy')) - mouseY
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
