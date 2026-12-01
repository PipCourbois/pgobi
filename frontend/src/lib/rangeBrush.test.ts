import { describe, it, expect } from 'vitest'
import { rowsInRange } from './rangeBrush'

describe('rowsInRange', () => {
  it('selects the rows whose values fall inside the range, inclusive', () => {
    expect(rowsInRange([1, 2, 3, 4, 5], 2, 4)).toEqual([1, 2, 3])
  })

  it('accepts the bounds in either order', () => {
    expect(rowsInRange([1, 2, 3, 4, 5], 4, 2)).toEqual([1, 2, 3])
  })

  it('never selects missing values', () => {
    expect(rowsInRange([Number.NaN, 2], 0, 10)).toEqual([1])
  })

  it('selects nothing when the range misses every value', () => {
    expect(rowsInRange([1, 2], 5, 6)).toEqual([])
  })
})
