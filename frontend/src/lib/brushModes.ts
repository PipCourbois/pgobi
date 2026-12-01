/**
 * Geometry for the lasso and polygon brushes, and the rules for combining selections.
 */

export type Point = [number, number]
export type BrushShape = 'rectangle' | 'lasso' | 'polygon'
export type BrushCombine = 'add' | 'remove'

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
