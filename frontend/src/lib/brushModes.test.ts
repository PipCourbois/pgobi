import { describe, it, expect } from 'vitest'
import {
  angleSelectionIndices,
  closesPolygon,
  distinctVertices,
  indicesInPolygon,
  nearestPositionIndex,
  pointInPolygon,
  wedgePolygon,
} from './brushModes'

describe('closesPolygon', () => {
  const triangle = [[0, 0], [100, 0], [50, 80]] as [number, number][]

  it('closes when the click lands on the first corner', () => {
    expect(closesPolygon([3, 2], triangle)).toBe(true)
  })

  it('does not close when the click is away from the first corner', () => {
    expect(closesPolygon([60, 60], triangle)).toBe(false)
  })

  it('needs at least three corners before a click can close', () => {
    expect(closesPolygon([0, 0], [[0, 0], [100, 0]])).toBe(false)
  })

  it('uses the given radius', () => {
    expect(closesPolygon([15, 0], triangle, 20)).toBe(true)
    expect(closesPolygon([15, 0], triangle, 10)).toBe(false)
  })
})

const square = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
] as [number, number][]

describe('pointInPolygon', () => {
  it('finds points inside and outside a square', () => {
    expect(pointInPolygon([5, 5], square)).toBe(true)
    expect(pointInPolygon([15, 5], square)).toBe(false)
  })

  it('works for a non-convex shape', () => {
    const notch = [
      [0, 0],
      [10, 0],
      [10, 10],
      [5, 5],
      [0, 10],
    ] as [number, number][]

    expect(pointInPolygon([1, 8], notch)).toBe(true)
    expect(pointInPolygon([5, 9], notch)).toBe(false)
  })
})

describe('indicesInPolygon', () => {
  it('returns the indices of the positions inside', () => {
    expect(indicesInPolygon([[5, 5], [20, 20], [1, 9]], square)).toEqual([0, 2])
  })

  it('selects nothing for a shape with fewer than three vertices', () => {
    expect(indicesInPolygon([[5, 5]], [[0, 0], [10, 10]])).toEqual([])
  })
})

describe('distinctVertices', () => {
  it('drops a vertex that repeats the previous one (a double-click)', () => {
    expect(
      distinctVertices([
        [0, 0],
        [10, 0],
        [10, 0],
        [10, 10],
      ])
    ).toEqual([
      [0, 0],
      [10, 0],
      [10, 10],
    ])
  })
})

describe('wedgePolygon', () => {
  it('spans the angle between the two directions from the origin', () => {
    const wedge = wedgePolygon([0, 0], 0, Math.PI / 2, 10)
    expect(pointInPolygon([1, 1], wedge)).toBe(true)
    expect(pointInPolygon([-1, 1], wedge)).toBe(false)
    expect(pointInPolygon([1, -1], wedge)).toBe(false)
  })

  it('reaches out to the radius along each edge', () => {
    const wedge = wedgePolygon([0, 0], 0, Math.PI / 2, 10)
    expect(pointInPolygon([0.1, 9], wedge)).toBe(true)
    expect(pointInPolygon([0.1, 11], wedge)).toBe(false)
  })

  it('takes the shorter arc when the end direction is clockwise of the start', () => {
    const wedge = wedgePolygon([0, 0], Math.PI / 2, 0, 10)
    expect(pointInPolygon([1, 1], wedge)).toBe(true)
  })

  it('is empty when the two directions are the same', () => {
    expect(wedgePolygon([0, 0], 1, 1, 10)).toEqual([])
  })
})

describe('angleSelectionIndices', () => {
  it('selects only the positions inside the wedge', () => {
    const positions = [
      [1, 1],
      [-1, 1],
      [2, 0.5],
    ] as [number, number][]
    expect(angleSelectionIndices(positions, [0, 0], 0, Math.PI / 2, 10)).toEqual([0, 2])
  })
})

describe('nearestPositionIndex', () => {
  it('finds the closest position within the distance', () => {
    const positions = [
      [0, 0],
      [10, 10],
      [30, 0],
    ] as [number, number][]
    expect(nearestPositionIndex(positions, [9, 11], 8)).toBe(1)
  })

  it('returns null when nothing is close enough', () => {
    expect(nearestPositionIndex([[0, 0]], [50, 50], 8)).toBeNull()
  })

  it('returns null for no positions', () => {
    expect(nearestPositionIndex([], [0, 0], 8)).toBeNull()
  })
})
