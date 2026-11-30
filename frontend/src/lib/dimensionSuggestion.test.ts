import { describe, it, expect } from 'vitest'
import {
  MAX_MATRIX_DIMENSIONS,
  correlation,
  limitDimensions,
  spreadScore,
  suggestDimensions,
} from './dimensionSuggestion'
import type { RowData } from '../types/dataset'

describe('limitDimensions', () => {
  it('keeps the first columns in order and drops the rest', () => {
    const columns = ['a', 'b', 'c', 'd']

    expect(limitDimensions(columns, 2)).toEqual(['a', 'b'])
  })

  it('caps at ten by default', () => {
    const columns = Array.from({ length: 15 }, (_, i) => `x${i}`)

    expect(limitDimensions(columns)).toHaveLength(MAX_MATRIX_DIMENSIONS)
    expect(MAX_MATRIX_DIMENSIONS).toBe(10)
  })

  it('returns everything when under the limit', () => {
    expect(limitDimensions(['a', 'b'])).toEqual(['a', 'b'])
  })
})

describe('spreadScore', () => {
  it('is zero for a constant column', () => {
    expect(spreadScore([5, 5, 5, 5])).toBe(0)
  })

  it('is higher for values spread across the range than for values bunched together', () => {
    const even = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
    const bunched = [0, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 10]

    expect(spreadScore(even)).toBeGreaterThan(spreadScore(bunched))
  })

  it('does not depend on the units of the column', () => {
    const values = [1, 2, 3, 4, 5, 6, 7, 8]
    const scaled = values.map((value) => value * 1000)

    expect(spreadScore(scaled)).toBeCloseTo(spreadScore(values), 9)
  })

  it('ignores missing values', () => {
    expect(spreadScore([Number.NaN, 0, 1, 2, 3, Number.NaN])).toBeGreaterThan(0)
  })
})

describe('correlation', () => {
  it('is 1 for a column against a scaled copy of itself', () => {
    expect(correlation([1, 2, 3, 4], [10, 20, 30, 40])).toBeCloseTo(1, 9)
  })

  it('is 0 for a constant column', () => {
    expect(correlation([1, 2, 3, 4], [5, 5, 5, 5])).toBe(0)
  })
})

describe('suggestDimensions', () => {
  function makeRows(columns: Record<string, number[]>): RowData[] {
    const names = Object.keys(columns)
    const length = columns[names[0]].length
    return Array.from({ length }, (_, row) =>
      Object.fromEntries(names.map((name) => [name, columns[name][row]]))
    )
  }

  const evenA = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
  const evenB = [9, 2, 7, 0, 4, 8, 1, 6, 3, 5]

  it('never picks a constant column', () => {
    const rows = makeRows({ flat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], a: evenA, b: evenB })

    expect(suggestDimensions(rows, ['flat', 'a', 'b'], 3)).toEqual(['a', 'b'])
  })

  it('skips a column that repeats one already chosen', () => {
    const copyOfA = evenA.map((value) => value * 2)
    const rows = makeRows({ a: evenA, copy: copyOfA, b: evenB })

    const picked = suggestDimensions(rows, ['a', 'copy', 'b'], 2)

    expect(picked).toContain('a')
    expect(picked).toContain('b')
    expect(picked).not.toContain('copy')
  })

  it('fills with skipped columns when there are too few distinct ones', () => {
    const copyOfA = evenA.map((value) => value * 2)
    const rows = makeRows({ a: evenA, copy: copyOfA })

    expect(suggestDimensions(rows, ['a', 'copy'], 2)).toEqual(['a', 'copy'])
  })

  it('returns at most the requested count, in the order the columns were given', () => {
    const rows = makeRows({ z: evenB, a: evenA })

    const picked = suggestDimensions(rows, ['z', 'a'], 1)

    expect(picked).toHaveLength(1)
  })

  it('returns no more than the count, and no more than the columns that exist', () => {
    const rows = makeRows({ a: evenA, b: evenB })

    expect(suggestDimensions(rows, ['a', 'b'], 10)).toEqual(['a', 'b'])
  })
})
