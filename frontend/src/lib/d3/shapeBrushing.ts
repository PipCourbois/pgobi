/**
 * Lasso and polygon brushing for a scatterplot.
 *
 * Both draw on a transparent layer over the plot. Lasso follows the mouse while it is held
 * down and closes when released. Polygon adds a vertex at each click, closes on double-click,
 * and Escape cancels the shape in progress. Angle: press to set the origin, drag to sweep a
 * wedge from the first movement's direction to the pointer, release to select.
 */

import * as d3 from 'd3'
import { closesPolygon, distinctVertices, indicesInPolygon, wedgePolygon, type Point } from '../brushModes'
import { DEFAULT_THEME, type Theme } from '../theme'

/** Whether keys pressed on this target belong to a text field rather than the plot */
function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

/** Pixels the pointer must travel from the origin before the angle brush sets its starting edge */
const ANGLE_START_PIXELS = 4

export interface ShapeBrushOptions {
  shape: 'lasso' | 'polygon' | 'angle'
  width: number
  height: number
  /** Each point's position in the plot's own coordinates, in row order */
  positions: Point[]
  onShape: (indices: number[]) => void
  theme?: Theme
}

/** Draw the chosen shape over the plot. Returns a cleanup function that removes everything it added. */
export function setupShapeBrush(group: d3.Selection<SVGGElement, unknown, null, undefined>, options: ShapeBrushOptions): () => void {
  const { shape, width, height, positions, onShape } = options
  const groupNode = group.node()
  if (!groupNode) return () => {}

  const capture = group
    .append('rect')
    .attr('class', 'shape-capture')
    .attr('width', width)
    .attr('height', height)
    .attr('fill', 'transparent')
    .style('cursor', 'crosshair')
  const drawing = group
    .append('path')
    .attr('class', 'shape-draw')
    .attr('fill', (options.theme ?? DEFAULT_THEME).colours.shapeBrushFill)
    .attr('stroke', (options.theme ?? DEFAULT_THEME).colours.brushAreaEdge)
    .attr('stroke-width', 1.5)
    .attr('stroke-dasharray', '4 4')
    // The shape is only a picture: clicks inside it must still reach the capture layer
    .style('pointer-events', 'none')

  let vertices: Point[] = []
  const draw = () => {
    drawing.attr('d', vertices.length === 0 ? '' : `M${vertices.map(([x, y]) => `${x},${y}`).join(' L')}`)
  }
  const finish = () => {
    const polygon = distinctVertices(vertices)
    vertices = []
    draw()
    if (polygon.length >= 3) onShape(indicesInPolygon(positions, polygon))
  }
  const cancel = () => {
    vertices = []
    draw()
  }

  const cleanups: (() => void)[] = []
  const listen = (target: EventTarget, type: string, handler: EventListener) => {
    target.addEventListener(type, handler)
    cleanups.push(() => target.removeEventListener(type, handler))
  }

  if (shape === 'lasso') {
    const onMove = (event: Event) => {
      vertices.push(d3.pointer(event as MouseEvent, groupNode) as Point)
      draw()
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      finish()
    }
    listen(capture.node() as Element, 'mousedown', (event) => {
      const start = d3.pointer(event as MouseEvent, groupNode) as Point
      vertices = [start]
      draw()
      window.addEventListener('mousemove', onMove)
      window.addEventListener('mouseup', onUp)
    })
    cleanups.push(() => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    })
  } else if (shape === 'angle') {
    const radius = Math.hypot(width, height)
    let origin: Point | null = null
    let startAngle: number | null = null
    const onMove = (event: Event) => {
      if (!origin) return
      const pointer = d3.pointer(event as MouseEvent, groupNode) as Point
      const dx = pointer[0] - origin[0]
      const dy = pointer[1] - origin[1]
      if (startAngle === null) {
        if (Math.hypot(dx, dy) < ANGLE_START_PIXELS) return
        startAngle = Math.atan2(dy, dx)
      }
      vertices = wedgePolygon(origin, startAngle, Math.atan2(dy, dx), radius)
      draw()
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      origin = null
      startAngle = null
      finish()
    }
    listen(capture.node() as Element, 'mousedown', (event) => {
      origin = d3.pointer(event as MouseEvent, groupNode) as Point
      startAngle = null
      vertices = []
      draw()
      window.addEventListener('mousemove', onMove)
      window.addEventListener('mouseup', onUp)
    })
    cleanups.push(() => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    })
  } else {
    listen(capture.node() as Element, 'click', (event) => {
      // Shift-click inspects a point instead of placing a polygon corner
      if ((event as MouseEvent).shiftKey) return
      const point = d3.pointer(event as MouseEvent, groupNode) as Point
      // A click on the first corner closes the shape, the same as a double-click
      if (closesPolygon(point, vertices)) {
        finish()
        return
      }
      vertices.push(point)
      draw()
    })
    listen(capture.node() as Element, 'dblclick', (event) => {
      event.preventDefault()
      finish()
    })
    listen(window, 'keydown', (event) => {
      const key = (event as KeyboardEvent).key
      // Keys typed into a text field (such as a label) belong to that field
      if (isTyping(event.target)) return
      if (key === 'Escape') cancel()
      if (key === 'Enter' && vertices.length >= 3) finish()
    })
  }

  return () => {
    cleanups.forEach((cleanup) => cleanup())
    capture.remove()
    drawing.remove()
  }
}
