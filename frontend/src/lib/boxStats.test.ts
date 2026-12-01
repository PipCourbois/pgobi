import { describe, it, expect } from 'vitest'
import { boxSummary, quantileSorted } from './boxStats'

describe('quantileSorted', () => {
  it('interpolates between sorted values', () => {
    expect(quantileSorted([1, 2, 3, 4], 0.5)).toBeCloseTo(2.5, 9)
    expect(quantileSorted([1, 2, 3, 4], 0.25)).toBeCloseTo(1.75, 9)
  })

  it('returns the only value for a single value', () => {
    expect(quantileSorted([7], 0.9)).toBe(7)
  })
})

describe('boxSummary', () => {
  it('gives the quartiles and median of the values', () => {
    const summary = boxSummary([1, 2, 3, 4, 5, 6, 7, 8, 9])

    expect(summary?.median).toBe(5)
    expect(summary?.q1).toBe(3)
    expect(summary?.q3).toBe(7)
  })

  it('reaches the whiskers to the furthest values inside 1.5 IQR and reports the rest as outliers', () => {
    const summary = boxSummary([1, 2, 3, 4, 5, 6, 7, 8, 9, 100])

    expect(summary?.whiskerHigh).toBe(9)
    expect(summary?.outliers).toEqual([100])
    expect(summary?.whiskerLow).toBe(1)
  })

  it('ignores missing values', () => {
    expect(boxSummary([Number.NaN, 2, 4])?.median).toBe(3)
  })

  it('returns null when there are no finite values', () => {
    expect(boxSummary([Number.NaN])).toBeNull()
  })
})
