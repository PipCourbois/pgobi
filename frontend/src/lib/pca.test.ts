import { describe, it, expect } from 'vitest'
import { cumulativeVariance } from './pca'

describe('cumulativeVariance', () => {
  it('adds up the variance share of each component in order', () => {
    const cumulative = cumulativeVariance([0.6, 0.3, 0.1])

    expect(cumulative[0]).toBeCloseTo(0.6, 9)
    expect(cumulative[1]).toBeCloseTo(0.9, 9)
    expect(cumulative[2]).toBeCloseTo(1.0, 9)
  })

  it('returns an empty list for no components', () => {
    expect(cumulativeVariance([])).toEqual([])
  })
})
