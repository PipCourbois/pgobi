/**
 * Geometry for the lasso and polygon brushes, and the rules for combining selections.
 */

export type Point = [number, number]
export type BrushShape = 'rectangle' | 'lasso' | 'polygon' | 'angle'
export type BrushCombine = 'add' | 'remove'

/** Arc steps used to approximate a wedge's curved edge */
const WEDGE_ARC_STEPS = 32

/** Two vertices closer than this (in pixels) count as the same click */
const SAME_VERTEX_PIXELS = 3

/** Ray casting: whether the point lies inside the polygon. Points on the edge may go either way. */
export function pointInPolygon(point: Point, polygon: Point[]): boolean {
  const [x, y] = point
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i]
    const [xj, yj] = polygon[j]
    const crosses = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi
    if (crosses) inside = !inside
  }
  return inside
}

/** Indices of the positions inside the polygon */
export function indicesInPolygon(positions: Point[], polygon: Point[]): number[] {
  if (polygon.length < 3) return []
  return positions.flatMap((position, index) => (pointInPolygon(position, polygon) ? [index] : []))
}

/** Drop repeated vertices (a double-click adds its point twice) so the polygon has no zero-length edges */
export function distinctVertices(vertices: Point[]): Point[] {
  return vertices.filter((vertex, i) => {
    if (i === 0) return true
    const [px, py] = vertices[i - 1]
    return Math.hypot(vertex[0] - px, vertex[1] - py) > SAME_VERTEX_PIXELS
  })
}

/** A click within this many pixels of the first corner closes the polygon */
export const CLOSE_POLYGON_PIXELS = 10

/** Whether a click closes the polygon: it lands on the first corner, and there are at least three corners */
export function closesPolygon(point: Point, vertices: Point[], radius: number = CLOSE_POLYGON_PIXELS): boolean {
  if (vertices.length < 3) return false
  const [x0, y0] = vertices[0]
  return Math.hypot(point[0] - x0, point[1] - y0) <= radius
}

/** The angle from a to b, going the shorter way round, in radians between -π and π */
function shortestSweep(startAngle: number, endAngle: number): number {
  const turn = Math.atan2(Math.sin(endAngle - startAngle), Math.cos(endAngle - startAngle))
  return turn
}

/**
 * A wedge-shaped region from the origin, between two directions (radians), out to the radius.
 * The wedge always takes the shorter arc between the directions. Returns [] when they are the same.
 */
export function wedgePolygon(
  origin: Point,
  startAngle: number,
  endAngle: number,
  radius: number
): Point[] {
  const sweep = shortestSweep(startAngle, endAngle)
  if (Math.abs(sweep) < 1e-9) return []

  const arc: Point[] = []
  for (let step = 0; step <= WEDGE_ARC_STEPS; step++) {
    const angle = startAngle + (sweep * step) / WEDGE_ARC_STEPS
    arc.push([origin[0] + radius * Math.cos(angle), origin[1] + radius * Math.sin(angle)])
  }
  return [origin, ...arc]
}

/** Indices of the positions inside the angle wedge from the origin */
export function angleSelectionIndices(
  positions: Point[],
  origin: Point,
  startAngle: number,
  endAngle: number,
  radius: number
): number[] {
  return indicesInPolygon(positions, wedgePolygon(origin, startAngle, endAngle, radius))
}

/** Index of the position closest to the target, if it lies within maxDistance; otherwise null */
export function nearestPositionIndex(positions: Point[], target: Point, maxDistance: number): number | null {
  let best: number | null = null
  let bestDistance = maxDistance
  positions.forEach(([x, y], index) => {
    const distance = Math.hypot(x - target[0], y - target[1])
    if (distance <= bestDistance) {
      best = index
      bestDistance = distance
    }
  })
  return best
}
