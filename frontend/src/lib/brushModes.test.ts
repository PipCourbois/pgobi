import { describe, it, expect } from 'vitest'
import { distinctVertices, indicesInPolygon, pointInPolygon } from './brushModes'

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
