import { describe, it, expect } from 'vitest'
import { holesIndex, centralMassIndex, ldaIndex, scoreProjection } from './indices'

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

describe('ldaIndex', () => {
  it('is 1 when each class sits at its own centre', () => {
    const points: [number, number][] = [[-5, 0], [-5, 0.1], [5, 0], [5, 0.1]]

    expect(ldaIndex(points, ['a', 'a', 'b', 'b'])).toBeGreaterThan(0.99)
  })

  it('is 0 when every class has the same centre', () => {
    const points: [number, number][] = [[-1, 0], [1, 0], [-1, 0], [1, 0]]

    expect(ldaIndex(points, ['a', 'a', 'b', 'b'])).toBeCloseTo(0, 9)
  })

  it('returns 0 without labels for each point', () => {
    expect(ldaIndex([[0, 0], [1, 1]], ['a'])).toBe(0)
  })
})

describe('scoreProjection', () => {
  it('scores lda with the labels', () => {
    const points: [number, number][] = [[-5, 0], [5, 0]]

    expect(scoreProjection('lda', points, ['a', 'b'])).toBeCloseTo(1, 9)
  })

  it('uses the named index', () => {
    const points = ring(1, 30)

    expect(scoreProjection('holes', points)).toBeCloseTo(holesIndex(points), 9)
    expect(scoreProjection('centralMass', points)).toBeCloseTo(centralMassIndex(points), 9)
  })
})
