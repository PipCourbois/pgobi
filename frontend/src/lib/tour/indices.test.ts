import { describe, it, expect } from 'vitest'
import { holesIndex, centralMassIndex, scoreProjection } from './indices'

/** Points on a ring of the given radius */
function ring(radius: number, count: number): [number, number][] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count
    return [radius * Math.cos(angle), radius * Math.sin(angle)]
  })
}

describe('holesIndex', () => {
  it('is higher for a ring with an empty centre than for a cluster at the centre', () => {
    const cluster: [number, number][] = ring(0.05, 40)

    expect(holesIndex(ring(2, 40))).toBeGreaterThan(holesIndex(cluster))
  })

  it('is 0 for points all at the origin', () => {
    expect(holesIndex([[0, 0], [0, 0]])).toBeCloseTo(0, 9)
  })

  it('returns 0 for no points', () => {
    expect(holesIndex([])).toBe(0)
  })
})

describe('centralMassIndex', () => {
  it('is one minus the holes index', () => {
    const points = ring(1, 30)

    expect(centralMassIndex(points)).toBeCloseTo(1 - holesIndex(points), 9)
  })

  it('is higher for points concentrated at the centre', () => {
    expect(centralMassIndex(ring(0.05, 40))).toBeGreaterThan(centralMassIndex(ring(2, 40)))
  })
})

describe('scoreProjection', () => {
  it('uses the named index', () => {
    const points = ring(1, 30)

    expect(scoreProjection('holes', points)).toBeCloseTo(holesIndex(points), 9)
    expect(scoreProjection('centralMass', points)).toBeCloseTo(centralMassIndex(points), 9)
  })
})
