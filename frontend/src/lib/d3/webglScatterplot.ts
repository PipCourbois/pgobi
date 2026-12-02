/**
 * WebGL points inside a D3 scatterplot
 *
 * Adds a canvas to the plot's SVG (through a foreignObject, so the axes and brush overlay
 * stay SVG) and draws the points on it. Returns null when WebGL is unavailable, so the
 * caller can draw SVG points instead.
 */

import type * as d3 from 'd3'
import { createPointRenderer } from '../webgl/pointRenderer'
import type { PointBuffers } from '../webgl/pointBuffers'

/** A drawn WebGL point layer: redraw with new buffers, or remove it */
export interface WebglPointLayer {
  redraw: (buffers: PointBuffers) => void
  cleanup: () => void
}

/**
 * Draw points on a canvas inside the plot group.
 *
 * @param group - The plot group or SVG root (already translated past any margins)
 * @param size - Inner plot size in CSS pixels
 * @param buffers - Packed point positions and visuals
 * @returns The layer, or null when WebGL 2 is not available
 */
export function drawWebglPoints(
  group: d3.Selection<any, unknown, any, any>,
  size: { width: number; height: number },
  buffers: PointBuffers
): WebglPointLayer | null {
  const host = group
    .append('foreignObject')
    .attr('class', 'webgl-points')
    .attr('x', 0)
    .attr('y', 0)
    .attr('width', size.width)
    .attr('height', size.height)

  const canvas = host.append('xhtml:canvas').node() as HTMLCanvasElement | null
  const renderer = canvas ? createPointRenderer(canvas) : null
  if (!renderer) {
    host.remove()
    return null
  }

  const pixelRatio = window.devicePixelRatio || 1
  const redraw = (next: PointBuffers) => renderer.draw(next, size, pixelRatio)
  redraw(buffers)
  return { redraw, cleanup: () => renderer.dispose() }
}
